import Matter from 'matter-js';
import { audioEngine } from './audioEngine';
import {
  advanceStreakAnnouncer,
  findMatchingChestIndex,
  isBufferFullAndStuck,
  resolveBufferAutoTransfers,
} from './economy';
import {
  BOARD_LOGICAL_HEIGHT,
  BOARD_LOGICAL_WIDTH,
  isPointInsidePlate,
} from './levelGenerator';
import { SCREW_PALETTE, type SpriteCache } from './spriteFactory';
import type {
  ActiveChest,
  BufferHole,
  LevelDefinition,
  PlateKind,
  ScrewColor,
  StreakState,
} from './types';

export interface RuntimeScrew {
  id: string;
  plateId: string;
  localX: number;
  localY: number;
  color: ScrewColor;
  iceLevel: number;
  removed: boolean;
  worldX: number;
  worldY: number;
  blocked: boolean;
  shakeTimer: number;
}

export interface RuntimePlate {
  id: string;
  kind: PlateKind;
  layer: number;
  width: number;
  height: number;
  body: Matter.Body;
  pivotConstraint: Matter.Constraint | null;
  dropped: boolean;
  shattered: boolean;
  opacity: number;
  screwIds: string[];
}

export interface FlyingScrewAnim {
  color: ScrewColor;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  targetX: number;
  targetY: number;
  progress: number; // 0..1
  duration: number;
  spinAngle: number;
  onArrive: () => void;
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  shape: 'shard' | 'dust' | 'spark';
}

export interface HudSnapshot {
  levelId: number;
  chests: ActiveChest[];
  remainingChestsCount: number;
  bufferHoles: BufferHole[];
  screwsRemaining: number;
  totalScrews: number;
  bossHp: number;
  bossMaxHp: number;
  bossHitFlash: number;
  hammerAimMode: boolean;
  elapsedSeconds: number;
  bufferPeakUsed: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStreakAnnounce: (label: string, voiceIndex: number) => void;
  onVictory: (elapsedSeconds: number, bufferPeakUsed: number) => void;
  onOutOfMoves: () => void;
  onScrewCleared: () => void;
}

const PARTICLE_POOL_SIZE = 220;
const FIXED_STEP_MS = 1000 / 120; // 120Hz zero-jitter physics sub-step

export class RoyalPhysicsSimulation {
  private engine: Matter.Engine;
  private level: LevelDefinition;
  private sprites: SpriteCache;
  private callbacks: EngineCallbacks;

  private plates: RuntimePlate[] = [];
  private screws: RuntimeScrew[] = [];
  private screwMap = new Map<string, RuntimeScrew>();
  private plateMap = new Map<string, RuntimePlate>();

  private chestQueue: ScrewColor[] = [];
  private activeChests: ActiveChest[] = [];
  private bufferHoles: BufferHole[] = [];
  private flyingScrews: FlyingScrewAnim[] = [];

  // Pre-allocated zero-GC particle ring buffer
  private particles: PooledParticle[] = [];
  private particleCursor = 0;

  private streakState: StreakState = { count: 0, lastUnscrewAt: 0, tier: 0, label: '' };
  private accumulatorMs = 0;
  private elapsedSeconds = 0;
  private bufferPeakUsed = 0;
  private bossHp = 0;
  private bossHitFlash = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private paused = false;
  private finished = false;
  private hammerAimMode = false;
  private equippedFrameId = 'frame_sandstone';
  private chestCounter = 0;
  private lastHudEmit = 0;
  private lastEmittedSecond = -1;
  private cachedBoardCanvas: HTMLCanvasElement | null = null;
  private cachedBoardFrameId = '';

  constructor(
    level: LevelDefinition,
    sprites: SpriteCache,
    callbacks: EngineCallbacks,
    equippedFrameId: string = 'frame_sandstone'
  ) {
    this.level = level;
    this.sprites = sprites;
    this.callbacks = callbacks;
    this.equippedFrameId = equippedFrameId;
    this.bossHp = level.bossMaxHp;

    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: 1.85, scale: 0.001 },
      positionIterations: 8,
      velocityIterations: 6,
    });

    // Pre-allocate pooled particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#fde68a',
        alpha: 1,
        life: 0,
        maxLife: 0.6,
        rotation: 0,
        vRot: 0,
        shape: 'dust',
      });
    }

    this.initBoard();
  }

  public setEquippedFrame(frameId: string): void {
    this.equippedFrameId = frameId;
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public isHammerAimMode(): boolean {
    return this.hammerAimMode;
  }

  public setHammerAimMode(active: boolean): void {
    this.hammerAimMode = active;
    this.emitHud(true);
  }

  private createMatterBodyForPlate(
    kind: PlateKind,
    x: number,
    y: number,
    w: number,
    h: number,
    angle: number
  ): Matter.Body {
    // ZERO-JITTER RULE: collisionFilter.mask = 0 so overlapping layers NEVER push/vibrate!
    const commonOpts: Matter.IBodyDefinition = {
      isStatic: true, // Strictly static while >= 2 screws!
      angle,
      frictionAir: 0.032,
      restitution: 0.05,
      density: 0.003,
      collisionFilter: {
        group: -1,
        category: 0x0002,
        mask: 0,
      },
    };

    switch (kind) {
      case 'plate_ruby_triangle':
        return Matter.Bodies.polygon(x, y, 3, Math.min(w, h) * 0.48, commonOpts);
      case 'plate_emerald_ring':
        return Matter.Bodies.circle(x, y, Math.min(w, h) * 0.48, commonOpts);
      case 'plate_amethyst_hex':
        return Matter.Bodies.polygon(x, y, 6, Math.min(w, h) * 0.48, commonOpts);
      case 'plate_glass_blue_bar':
      case 'plate_wood_square_frame':
      case 'plate_gold_L_bracket':
      default:
        return Matter.Bodies.rectangle(x, y, w, h, commonOpts);
    }
  }

  private initBoard(): void {
    // 5 initial Buffer Holes
    this.bufferHoles = Array.from({ length: 5 }, (_, index) => ({
      index,
      screwColor: null,
    }));

    // 3 initial active Colored Chests from queue
    this.chestQueue = [...this.level.chestQueue];
    this.activeChests = [];
    for (let i = 0; i < 3; i++) {
      const nextColor = this.chestQueue.shift();
      if (nextColor) {
        this.activeChests.push({
          id: `chest_${++this.chestCounter}`,
          color: nextColor,
          filled: 0,
          enteringProgress: 1,
          pulseTimer: 0,
        });
      }
    }

    // Build plates sorted by layer ascending (0 = bottom, top drawn last)
    const sortedPlates = [...this.level.plates].sort((a, b) => a.layer - b.layer);

    for (const pSpec of sortedPlates) {
      const body = this.createMatterBodyForPlate(
        pSpec.kind,
        pSpec.x,
        pSpec.y,
        pSpec.width,
        pSpec.height,
        pSpec.angle
      );
      Matter.World.add(this.engine.world, body);

      const screwIds: string[] = [];
      for (const sSpec of pSpec.screws) {
        const cos = Math.cos(pSpec.angle);
        const sin = Math.sin(pSpec.angle);
        const worldX = pSpec.x + sSpec.localX * cos - sSpec.localY * sin;
        const worldY = pSpec.y + sSpec.localX * sin + sSpec.localY * cos;

        const rScrew: RuntimeScrew = {
          id: sSpec.id,
          plateId: pSpec.id,
          localX: sSpec.localX,
          localY: sSpec.localY,
          color: sSpec.color,
          iceLevel: sSpec.iceLevel,
          removed: false,
          worldX,
          worldY,
          blocked: false,
          shakeTimer: 0,
        };
        this.screws.push(rScrew);
        this.screwMap.set(rScrew.id, rScrew);
        screwIds.push(rScrew.id);
      }

      const rPlate: RuntimePlate = {
        id: pSpec.id,
        kind: pSpec.kind,
        layer: pSpec.layer,
        width: pSpec.width,
        height: pSpec.height,
        body,
        pivotConstraint: null,
        dropped: false,
        shattered: false,
        opacity: 1,
        screwIds,
      };
      this.plates.push(rPlate);
      this.plateMap.set(rPlate.id, rPlate);

      // Verify initial static status: >= 2 screws MUST be strictly static
      if (screwIds.length >= 2) {
        Matter.Body.setStatic(body, true);
      }
    }

    this.recomputeScrewPositionsAndOcclusion();
    this.emitHud(true);
  }

  private recomputeScrewPositionsAndOcclusion(): void {
    // Sync each active screw's world position from its parent plate transform
    for (const plate of this.plates) {
      const cos = Math.cos(plate.body.angle);
      const sin = Math.sin(plate.body.angle);
      for (const sid of plate.screwIds) {
        const s = this.screwMap.get(sid);
        if (!s || s.removed) continue;
        s.worldX = plate.body.position.x + s.localX * cos - s.localY * sin;
        s.worldY = plate.body.position.y + s.localX * sin + s.localY * cos;
      }
    }

    // Check if any higher-layer active plate covers this screw
    for (const s of this.screws) {
      if (s.removed) {
        s.blocked = false;
        continue;
      }
      const parent = this.plateMap.get(s.plateId);
      if (!parent) continue;
      let isBlocked = false;
      for (const other of this.plates) {
        if (other.dropped || other.shattered) continue;
        if (other.layer <= parent.layer) continue;
        if (
          isPointInsidePlate(s.worldX, s.worldY, {
            kind: other.kind,
            x: other.body.position.x,
            y: other.body.position.y,
            width: other.width,
            height: other.height,
            angle: other.body.angle,
          })
        ) {
          isBlocked = true;
          break;
        }
      }
      s.blocked = isBlocked;
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    shape: 'shard' | 'dust' | 'spark',
    speedScale: number = 1
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const spd = (55 + Math.random() * 145) * speedScale;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 14;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd - 45;
      p.size = shape === 'shard' ? 4 + Math.random() * 6 : 2.5 + Math.random() * 4;
      p.color = color;
      p.alpha = 1;
      p.life = 0;
      p.maxLife = 0.38 + Math.random() * 0.42;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 12;
      p.shape = shape;
    }
  }

  private vibrate(pattern: number | number[]): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  public handleBoardClick(logicalX: number, logicalY: number): boolean {
    if (this.paused || this.finished) return false;

    // Hammer Smash target mode: smash the topmost plate under pointer!
    if (this.hammerAimMode) {
      for (let i = this.plates.length - 1; i >= 0; i--) {
        const plate = this.plates[i];
        if (plate.dropped || plate.shattered) continue;
        if (
          isPointInsidePlate(logicalX, logicalY, {
            kind: plate.kind,
            x: plate.body.position.x,
            y: plate.body.position.y,
            width: plate.width,
            height: plate.height,
            angle: plate.body.angle,
          })
        ) {
          this.hammerAimMode = false;
          this.smashPlateWithHammer(plate);
          return true;
        }
      }
      return false;
    }

    // Find topmost clickable screw within generous touch radius (28 logical px)
    let bestScrew: RuntimeScrew | null = null;
    let bestLayer = -1;
    let bestDist = 29;

    for (const s of this.screws) {
      if (s.removed) continue;
      const parent = this.plateMap.get(s.plateId);
      if (!parent || parent.dropped || parent.shattered) continue;
      const d = Math.hypot(logicalX - s.worldX, logicalY - s.worldY);
      if (d <= bestDist && parent.layer >= bestLayer) {
        bestDist = d;
        bestLayer = parent.layer;
        bestScrew = s;
      }
    }

    if (!bestScrew) return false;

    // Blocked by upper plate or frozen in ice -> gentle shake + feedback
    if (bestScrew.blocked || bestScrew.iceLevel > 0) {
      bestScrew.shakeTimer = 0.28;
      if (bestScrew.iceLevel > 0) {
        audioEngine.play('ice_crack');
        this.spawnParticles(bestScrew.worldX, bestScrew.worldY, 6, '#bae6fd', 'shard', 0.65);
      } else {
        audioEngine.play('button_click');
      }
      return false;
    }

    return this.unscrewScrew(bestScrew);
  }

  private unscrewScrew(screw: RuntimeScrew): boolean {
    const chestIdx = findMatchingChestIndex(this.activeChests, screw.color);
    let targetBufferIdx = -1;
    if (chestIdx === -1) {
      targetBufferIdx = this.bufferHoles.findIndex((h) => h.screwColor === null);
      if (targetBufferIdx === -1) {
        // Buffer completely full & screw doesn't match active chest!
        screw.shakeTimer = 0.3;
        audioEngine.play('out_of_moves');
        this.checkDefeatOrVictory();
        return false;
      }
    }

    // Remove screw from plate
    screw.removed = true;
    audioEngine.play('unscrew');
    this.vibrate(12);
    this.callbacks.onScrewCleared();

    // Update 10-second rapid-unscrew streak announcer!
    const streakResult = advanceStreakAnnouncer(this.streakState, performance.now());
    this.streakState = streakResult.next;
    if (streakResult.announced) {
      const voiceKey = `voice_${streakResult.announced.voiceIndex}` as
        | 'voice_1'
        | 'voice_2'
        | 'voice_3'
        | 'voice_4'
        | 'voice_5'
        | 'voice_6';
      audioEngine.play(voiceKey);
      this.callbacks.onStreakAnnounce(
        streakResult.announced.label,
        streakResult.announced.voiceIndex
      );
    }

    // Thaw Ice-Locked Screws by 1 tier on every successful unscrew!
    let thawedAny = false;
    for (const other of this.screws) {
      if (!other.removed && other.iceLevel > 0) {
        other.iceLevel = Math.max(0, other.iceLevel - 1);
        thawedAny = true;
        this.spawnParticles(
          other.worldX,
          other.worldY,
          other.iceLevel === 0 ? 12 : 5,
          '#e0f2fe',
          'shard',
          0.8
        );
      }
    }
    if (thawedAny) {
      audioEngine.play('ice_crack');
    }

    // Update parent plate physics strictly obeying the ZERO-JITTER state machine!
    const parent = this.plateMap.get(screw.plateId);
    if (parent && !parent.dropped && !parent.shattered) {
      this.updatePlatePhysicsAfterUnscrew(parent);
    }

    // Spawn metallic glint at unscrew site
    this.spawnParticles(
      screw.worldX,
      screw.worldY,
      8,
      SCREW_PALETTE[screw.color].light,
      'spark',
      0.85
    );

    // Reserve destination slot immediately so rapid clicks never double-book a chest/hole
    if (chestIdx !== -1) {
      const targetChest = this.activeChests[chestIdx];
      targetChest.filled += 1;
      const chestTargetX = 82 + chestIdx * 118;
      const chestTargetY = -28; // flies up into HUD chest dock!
      const completed = targetChest.filled >= 3;
      const chestIdSnapshot = targetChest.id;

      this.launchFlyingScrew(screw.color, screw.worldX, screw.worldY, chestTargetX, chestTargetY, () => {
        audioEngine.play('chest_fill');
        const c = this.activeChests.find((ch) => ch.id === chestIdSnapshot);
        if (c) c.pulseTimer = 0.25;
        if (completed) {
          this.handleChestCompleted(chestIdSnapshot);
        } else {
          this.checkDefeatOrVictory();
        }
        this.emitHud(true);
      });
    } else if (targetBufferIdx !== -1) {
      this.bufferHoles[targetBufferIdx].screwColor = screw.color;
      const usedCount = this.bufferHoles.filter((h) => h.screwColor !== null).length;
      this.bufferPeakUsed = Math.max(this.bufferPeakUsed, usedCount);

      const holeX = 56 + targetBufferIdx * (288 / Math.max(4, this.bufferHoles.length - 1));
      const holeY = -8;
      this.launchFlyingScrew(screw.color, screw.worldX, screw.worldY, holeX, holeY, () => {
        this.checkDefeatOrVictory();
        this.emitHud(true);
      });
    }

    this.recomputeScrewPositionsAndOcclusion();
    this.emitHud(true);
    return true;
  }

  private updatePlatePhysicsAfterUnscrew(plate: RuntimePlate): void {
    const activeScrews = plate.screwIds
      .map((id) => this.screwMap.get(id)!)
      .filter((s) => s && !s.removed);

    if (activeScrews.length >= 2) {
      // STRICT ZERO-JITTER: Keep strictly static at >= 2 screws
      Matter.Body.setStatic(plate.body, true);
      Matter.Body.setVelocity(plate.body, { x: 0, y: 0 });
      Matter.Body.setAngularVelocity(plate.body, 0);
      return;
    }

    if (activeScrews.length === 1) {
      // Switch to smooth damped pendulum swing around the single remaining screw!
      const pivotScrew = activeScrews[0];
      if (plate.pivotConstraint) {
        Matter.World.remove(this.engine.world, plate.pivotConstraint);
      }
      Matter.Body.setStatic(plate.body, false);
      Matter.Body.setVelocity(plate.body, { x: 0, y: 0 });

      const dx = pivotScrew.worldX - plate.body.position.x;
      const dy = pivotScrew.worldY - plate.body.position.y;

      plate.pivotConstraint = Matter.Constraint.create({
        pointA: { x: pivotScrew.worldX, y: pivotScrew.worldY },
        bodyB: plate.body,
        pointB: { x: dx, y: dy },
        stiffness: 0.96,
        damping: 0.14,
        length: 0,
      });
      Matter.World.add(this.engine.world, plate.pivotConstraint);

      // Gentle rotational nudge so it visibly swings with weight
      const torqueDir = dx >= 0 ? -0.025 : 0.025;
      Matter.Body.setAngularVelocity(plate.body, torqueDir);
      return;
    }

    // 0 screws left -> clean gravity fall + shard/dust particles + haptics!
    if (plate.pivotConstraint) {
      Matter.World.remove(this.engine.world, plate.pivotConstraint);
      plate.pivotConstraint = null;
    }
    Matter.Body.setStatic(plate.body, false);
    Matter.Body.setVelocity(plate.body, {
      x: (Math.random() - 0.5) * 1.4,
      y: 1.5,
    });
    Matter.Body.setAngularVelocity(plate.body, (Math.random() - 0.5) * 0.08);
    plate.dropped = true;
    this.hitstopTimer = 0.032;
    this.trauma = Math.min(1, this.trauma + 0.28);

    const isGlass =
      plate.kind === 'plate_glass_blue_bar' ||
      plate.kind === 'plate_ruby_triangle' ||
      plate.kind === 'plate_emerald_ring' ||
      plate.kind === 'plate_amethyst_hex';
    audioEngine.play(isGlass ? 'glass_break' : 'plate_drop');
    this.vibrate([16, 20, 12]);

    const burstColor =
      plate.kind === 'plate_glass_blue_bar'
        ? '#7dd3fc'
        : plate.kind === 'plate_ruby_triangle'
        ? '#fda4af'
        : plate.kind === 'plate_emerald_ring'
        ? '#6ee7b7'
        : plate.kind === 'plate_amethyst_hex'
        ? '#d8b4fe'
        : plate.kind === 'plate_gold_L_bracket'
        ? '#fde047'
        : '#d6a46c';

    this.spawnParticles(
      plate.body.position.x,
      plate.body.position.y,
      20,
      burstColor,
      isGlass ? 'shard' : 'dust',
      1.2
    );
  }

  private launchFlyingScrew(
    color: ScrewColor,
    startX: number,
    startY: number,
    targetX: number,
    targetY: number,
    onArrive: () => void
  ): void {
    const midX = (startX + targetX) * 0.5 + (startX < BOARD_LOGICAL_WIDTH / 2 ? -42 : 42);
    const midY = Math.min(startY, targetY) - 65;
    this.flyingScrews.push({
      color,
      startX,
      startY,
      ctrlX: midX,
      ctrlY: midY,
      targetX,
      targetY,
      progress: 0,
      duration: 0.32,
      spinAngle: 0,
      onArrive,
    });
  }

  private handleChestCompleted(chestId: string): void {
    const idx = this.activeChests.findIndex((c) => c.id === chestId);
    if (idx === -1) return;

    audioEngine.play('chest_complete');
    this.vibrate([22, 30, 26]);
    this.trauma = Math.min(1, this.trauma + 0.35);

    // Boss King Anubis takes 100 damage per completed chest!
    if (this.level.isBoss && this.bossHp > 0) {
      this.bossHp = Math.max(0, this.bossHp - 100);
      this.bossHitFlash = 0.35;
    }

    // Slide in next chest from queue
    const nextColor = this.chestQueue.shift();
    if (nextColor) {
      this.activeChests[idx] = {
        id: `chest_${++this.chestCounter}`,
        color: nextColor,
        filled: 0,
        enteringProgress: 0,
        pulseTimer: 0.3,
      };
    } else {
      this.activeChests.splice(idx, 1);
    }

    // Auto-transfer waiting buffer screws into newly arrived matching Chests!
    this.runBufferAutoTransfers();
    this.checkDefeatOrVictory();
    this.emitHud(true);
  }

  private runBufferAutoTransfers(): void {
    const { transfers, nextChests, nextHoles } = resolveBufferAutoTransfers(
      this.activeChests,
      this.bufferHoles
    );
    if (transfers.length === 0) return;

    this.activeChests = nextChests;
    this.bufferHoles = nextHoles;

    // Trigger animations & cascading completions if any chest filled to 3/3!
    const completedIds: string[] = [];
    for (const t of transfers) {
      const holeX = 56 + t.holeIndex * (288 / Math.max(4, this.bufferHoles.length - 1));
      const chestX = 82 + t.chestIndex * 118;
      const chest = this.activeChests[t.chestIndex];
      if (chest && chest.filled >= 3 && !completedIds.includes(chest.id)) {
        completedIds.push(chest.id);
      }
      this.launchFlyingScrew(t.color, holeX, 16, chestX, -28, () => {
        audioEngine.play('chest_fill');
      });
    }

    if (completedIds.length > 0) {
      setTimeout(() => {
        if (!this.finished) {
          for (const cid of completedIds) {
            this.handleChestCompleted(cid);
          }
        }
      }, 260);
    }
  }

  private checkDefeatOrVictory(): void {
    if (this.finished) return;

    const remainingBoardScrews = this.screws.filter((s) => !s.removed);
    const remainingBufferScrews = this.bufferHoles.filter((h) => h.screwColor !== null);
    const incompleteChests = this.activeChests.filter((c) => c.filled < 3);

    if (
      remainingBoardScrews.length === 0 &&
      remainingBufferScrews.length === 0 &&
      this.chestQueue.length === 0 &&
      incompleteChests.length === 0 &&
      this.flyingScrews.length === 0
    ) {
      this.finished = true;
      audioEngine.play('victory');
      this.vibrate([30, 40, 60]);
      this.callbacks.onVictory(this.elapsedSeconds, this.bufferPeakUsed);
      return;
    }

    // Check Out of Moves only after flights finish
    if (this.flyingScrews.length === 0) {
      const unlockedColors = remainingBoardScrews
        .filter((s) => !s.blocked && s.iceLevel === 0)
        .map((s) => s.color);
      if (isBufferFullAndStuck(this.activeChests, this.bufferHoles, unlockedColors)) {
        this.finished = true;
        audioEngine.play('out_of_moves');
        this.callbacks.onOutOfMoves();
      }
    }
  }

  // ---- BOOSTER IMPLEMENTATIONS ----

  public addExtraBufferHole(): boolean {
    if (this.bufferHoles.length >= 7) return false;
    this.bufferHoles.push({
      index: this.bufferHoles.length,
      screwColor: null,
      lockedExtra: true,
    });
    // If we were in out_of_moves (revive), resume gameplay cleanly!
    this.finished = false;
    this.paused = false;
    audioEngine.play('chest_complete');
    this.emitHud(true);
    return true;
  }

  public smashPlateWithHammer(targetPlate?: RuntimePlate): boolean {
    const plate =
      targetPlate ??
      [...this.plates].reverse().find((p) => !p.dropped && !p.shattered);
    if (!plate) return false;

    if (plate.pivotConstraint) {
      Matter.World.remove(this.engine.world, plate.pivotConstraint);
      plate.pivotConstraint = null;
    }
    plate.shattered = true;
    plate.dropped = true;
    Matter.Body.setStatic(plate.body, false);
    Matter.Body.setPosition(plate.body, { x: plate.body.position.x, y: 900 });

    audioEngine.play('booster_hammer');
    this.hitstopTimer = 0.055;
    this.trauma = 0.75;
    this.vibrate([35, 30, 45]);
    this.spawnParticles(
      plate.body.position.x,
      plate.body.position.y,
      34,
      '#fde047',
      'shard',
      1.45
    );

    // Release its screws safely into matching chests or pull out matching triplets
    for (const sid of plate.screwIds) {
      const s = this.screwMap.get(sid);
      if (!s || s.removed) continue;
      s.removed = true;
      this.callbacks.onScrewCleared();
      const cIdx = findMatchingChestIndex(this.activeChests, s.color);
      if (cIdx !== -1) {
        const chest = this.activeChests[cIdx];
        chest.filled += 1;
        if (chest.filled >= 3) {
          this.handleChestCompleted(chest.id);
        }
      } else {
        // Check if queued chest has this color — remove 1 credit cleanly by swapping a board/buffer screw or putting in buffer
        const emptyHole = this.bufferHoles.find((h) => h.screwColor === null);
        if (emptyHole) {
          emptyHole.screwColor = s.color;
        } else {
          // Even if buffer is full, hammer safely vaporizes the screw and fills the matching queued/active chest slot
          const qIdx = this.chestQueue.indexOf(s.color);
          if (qIdx !== -1) {
            // Convert one matching screw credit cleanly
            const activeNeed = this.activeChests.find((c) => c.filled < 3);
            if (activeNeed) {
              activeNeed.filled += 1;
              if (activeNeed.filled >= 3) this.handleChestCompleted(activeNeed.id);
            }
          }
        }
      }
    }

    this.recomputeScrewPositionsAndOcclusion();
    this.runBufferAutoTransfers();
    this.checkDefeatOrVictory();
    this.emitHud(true);
    return true;
  }

  public useScarabMagnet(): boolean {
    const targetChest = this.activeChests.find((c) => c.filled < 3);
    if (!targetChest) return false;
    const needed = 3 - targetChest.filled;
    let collected = 0;

    // Pull from buffer holes first
    for (const hole of this.bufferHoles) {
      if (collected >= needed) break;
      if (hole.screwColor === targetChest.color) {
        hole.screwColor = null;
        collected++;
      }
    }

    // Pull remaining matching screws straight from the board (even ice/buried ones!)
    for (const s of this.screws) {
      if (collected >= needed) break;
      if (!s.removed && s.color === targetChest.color) {
        s.removed = true;
        s.iceLevel = 0;
        collected++;
        this.callbacks.onScrewCleared();
        this.spawnParticles(s.worldX, s.worldY, 12, '#fde047', 'spark', 1.1);
        const parent = this.plateMap.get(s.plateId);
        if (parent && !parent.dropped && !parent.shattered) {
          this.updatePlatePhysicsAfterUnscrew(parent);
        }
      }
    }

    if (collected === 0) return false;
    audioEngine.play('booster_magnet');
    this.vibrate([20, 25, 35]);
    targetChest.filled += collected;
    if (targetChest.filled >= 3) {
      this.handleChestCompleted(targetChest.id);
    }

    this.recomputeScrewPositionsAndOcclusion();
    this.checkDefeatOrVictory();
    this.emitHud(true);
    return true;
  }

  public useShuffleBooster(): boolean {
    const activeColors = this.activeChests
      .filter((c) => c.filled < 3)
      .map((c) => c.color);
    const remaining = this.screws.filter((s) => !s.removed);
    if (remaining.length < 2 || activeColors.length === 0) return false;

    // Swap colors between buried matching screws and currently accessible top-layer screws
    // Preserves exact color triplet counts so the level ALWAYS remains 100% solvable!
    const accessible = remaining.filter((s) => !s.blocked && s.iceLevel === 0);
    const buriedMatching = remaining.filter(
      (s) => (s.blocked || s.iceLevel > 0) && activeColors.includes(s.color)
    );

    let swaps = 0;
    for (let i = 0; i < Math.min(accessible.length, buriedMatching.length); i++) {
      const a = accessible[i];
      if (activeColors.includes(a.color)) continue;
      const b = buriedMatching[i];
      const tmp = a.color;
      a.color = b.color;
      b.color = tmp;
      swaps++;
    }

    // If nothing was buried, rotate all remaining screw colors cyclically for fresh layout
    if (swaps === 0 && remaining.length >= 2) {
      const firstColor = remaining[0].color;
      for (let i = 0; i < remaining.length - 1; i++) {
        remaining[i].color = remaining[i + 1].color;
      }
      remaining[remaining.length - 1].color = firstColor;
    }

    audioEngine.play('booster_shuffle');
    this.vibrate(20);
    for (const s of remaining) {
      this.spawnParticles(s.worldX, s.worldY, 4, SCREW_PALETTE[s.color].light, 'spark', 0.7);
    }
    this.emitHud(true);
    return true;
  }

  public step(rawDtSeconds: number): void {
    const dt = Math.min(rawDtSeconds, 0.033);
    if (this.paused) return;

    // Decay trauma, hit flash & shake timers in real time
    this.trauma = Math.max(0, this.trauma - dt * 2.4);
    this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);

    for (const c of this.activeChests) {
      if (c.enteringProgress < 1) {
        c.enteringProgress = Math.min(1, c.enteringProgress + dt * 4.5);
      }
      if (c.pulseTimer > 0) {
        c.pulseTimer = Math.max(0, c.pulseTimer - dt);
      }
    }

    for (const s of this.screws) {
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
    }

    // Update flying screws (smooth 360deg unscrew + Bezier curve)
    for (let i = this.flyingScrews.length - 1; i >= 0; i--) {
      const f = this.flyingScrews[i];
      f.progress += dt / f.duration;
      f.spinAngle += dt * Math.PI * 6.5; // crisp 360deg+ unscrew spin
      if (f.progress >= 1) {
        this.flyingScrews.splice(i, 1);
        f.onArrive();
      }
    }

    // Update zero-GC pooled particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    // Hitstop pauses physics for 30-55ms on heavy shatters while FX stay crisp
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (!this.finished) {
      this.elapsedSeconds += dt;
    }

    // Fixed 120Hz Matter.js sub-stepping
    this.accumulatorMs += dt * 1000;
    let steps = 0;
    while (this.accumulatorMs >= FIXED_STEP_MS && steps < 4) {
      Matter.Engine.update(this.engine, FIXED_STEP_MS);
      this.accumulatorMs -= FIXED_STEP_MS;
      steps++;
    }

    // Fade fallen plates out cleanly once they drop below the board
    for (const plate of this.plates) {
      if (plate.dropped && !plate.shattered && plate.body.position.y > BOARD_LOGICAL_HEIGHT + 70) {
        plate.opacity = Math.max(0, plate.opacity - dt * 2.5);
      }
    }

    this.recomputeScrewPositionsAndOcclusion();

    // Emit clock updates strictly on discrete whole-second changes (zero React churn)
    const wholeSec = Math.floor(this.elapsedSeconds);
    if (wholeSec !== this.lastEmittedSecond) {
      this.lastEmittedSecond = wholeSec;
      this.emitHud(true);
    }
  }

  public render(ctx: CanvasRenderingContext2D, cssWidth: number, cssHeight: number): void {
    const scaleX = cssWidth / BOARD_LOGICAL_WIDTH;
    const scaleY = cssHeight / BOARD_LOGICAL_HEIGHT;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (cssWidth - BOARD_LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (cssHeight - BOARD_LOGICAL_HEIGHT * scale) * 0.5;

    ctx.clearRect(0, 0, cssWidth, cssHeight);

    ctx.save();
    // Subtle camera trauma shake on hammer smash / chest blast
    const shakeMag = this.trauma * this.trauma * 7;
    const sx = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag : 0;
    const sy = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag : 0;

    ctx.translate(offsetX + sx, offsetY + sy);
    ctx.scale(scale, scale);

    // 1. Temple Board Backdrop (cycling across 20 Temple Board Themes!)
    this.drawTempleBoardBackdrop(ctx);

    // 2. Render plates & their attached screws strictly by layer order (0..4)
    for (const plate of this.plates) {
      if (plate.shattered || plate.opacity <= 0.01) continue;
      this.drawPlate(ctx, plate);
      for (const sid of plate.screwIds) {
        const s = this.screwMap.get(sid);
        if (!s || s.removed) continue;
        this.drawScrew(ctx, s);
      }
    }

    // 3. Flying unscrewed screws along curved Bezier paths with 360deg spin
    for (const f of this.flyingScrews) {
      const t = Math.min(1, f.progress);
      const ease = 1 - Math.pow(1 - t, 3);
      const inv = 1 - ease;
      const x = inv * inv * f.startX + 2 * inv * ease * f.ctrlX + ease * ease * f.targetX;
      const y = inv * inv * f.startY + 2 * inv * ease * f.ctrlY + ease * ease * f.targetY;
      const sc = 1 + Math.sin(t * Math.PI) * 0.35;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.spinAngle);
      ctx.scale(sc, sc);
      const sprite = this.sprites.bakedScrews[f.color];
      ctx.drawImage(sprite, -18, -18, 36, 36);
      ctx.restore();
    }

    // 4. Pooled shard / dust / gold spark particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.75, p.size * 0.4);
        ctx.lineTo(-p.size * 0.75, p.size * 0.7);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.fillRect(-p.size * 0.9, -1.3, p.size * 1.8, 2.6);
        ctx.fillRect(-1.3, -p.size * 0.9, 2.6, p.size * 1.8);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawTempleBoardBackdrop(ctx: CanvasRenderingContext2D): void {
    const w = BOARD_LOGICAL_WIDTH;
    const h = BOARD_LOGICAL_HEIGHT;

    if (!this.cachedBoardCanvas || this.cachedBoardFrameId !== this.equippedFrameId) {
      const off = document.createElement('canvas');
      off.width = w * 2;
      off.height = h * 2;
      const octx = off.getContext('2d')!;
      octx.scale(2, 2);

      const theme = this.level.boardTheme;
      octx.save();
      octx.beginPath();
      octx.roundRect(4, 4, w - 8, h - 8, 22);
      octx.clip();

      if (this.sprites.boardBaseImage) {
        octx.drawImage(this.sprites.boardBaseImage, 0, 0, w, h);
      } else {
        octx.fillStyle = '#1b1824';
        octx.fillRect(0, 0, w, h);
      }

      octx.fillStyle = theme.tintRgba;
      octx.fillRect(0, 0, w, h);

      const spot = octx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 230);
      spot.addColorStop(0, 'rgba(255, 240, 200, 0.08)');
      spot.addColorStop(1, 'rgba(6, 4, 10, 0.48)');
      octx.fillStyle = spot;
      octx.fillRect(0, 0, w, h);
      octx.restore();

      const frameColor =
        this.equippedFrameId === 'frame_lapis_gold'
          ? '#3b82f6'
          : this.equippedFrameId === 'frame_emerald_scarab'
          ? '#10b981'
          : this.equippedFrameId === 'frame_anubis_obsidian'
          ? '#a855f7'
          : theme.borderHex;

      octx.save();
      octx.strokeStyle = frameColor;
      octx.lineWidth = 4;
      octx.beginPath();
      octx.roundRect(5, 5, w - 10, h - 10, 21);
      octx.stroke();

      octx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      octx.lineWidth = 1.5;
      octx.beginPath();
      octx.roundRect(10, 10, w - 20, h - 20, 17);
      octx.stroke();
      octx.restore();

      this.cachedBoardCanvas = off;
      this.cachedBoardFrameId = this.equippedFrameId;
    }

    ctx.drawImage(this.cachedBoardCanvas, 0, 0, w, h);
  }

  private drawPlate(ctx: CanvasRenderingContext2D, plate: RuntimePlate): void {
    const extImg = this.sprites.externalPlates[plate.kind];
    const sprite = extImg ?? this.sprites.bakedPlates[plate.kind];

    ctx.save();
    ctx.globalAlpha = plate.opacity;
    ctx.translate(plate.body.position.x, plate.body.position.y);
    ctx.rotate(plate.body.angle);

    // Zero-cost pre-baked depth offset (avoids O(r^2) per-frame Gaussian shadowBlur)
    const drawPad = extImg ? 0 : 14;
    ctx.drawImage(
      sprite,
      -plate.width / 2 - drawPad,
      -plate.height / 2 - drawPad,
      plate.width + drawPad * 2,
      plate.height + drawPad * 2
    );

    // Tactile recessed golden-rimmed screw holes visible through the plate
    for (const sid of plate.screwIds) {
      const s = this.screwMap.get(sid);
      if (!s) continue;
      ctx.beginPath();
      ctx.arc(s.localX, s.localY, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 6, 12, 0.72)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.stroke();
    }

    // If Hammer Aim Mode is active, show crisp golden target outline on live plates
    if (this.hammerAimMode && !plate.dropped) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-plate.width / 2, -plate.height / 2, plate.width, plate.height);
    }

    ctx.restore();
  }

  private drawScrew(ctx: CanvasRenderingContext2D, screw: RuntimeScrew): void {
    const sprite = this.sprites.bakedScrews[screw.color];
    const shakeX =
      screw.shakeTimer > 0 ? Math.sin(screw.shakeTimer * 55) * 4.5 : 0;

    ctx.save();
    ctx.translate(screw.worldX + shakeX, screw.worldY);

    if (screw.blocked) {
      ctx.globalAlpha = 0.55;
    }

    // Subtle pulsing ring when this screw matches an active chest and is unlocked!
    if (
      !screw.blocked &&
      screw.iceLevel === 0 &&
      findMatchingChestIndex(this.activeChests, screw.color) !== -1
    ) {
      const pulse = 0.55 + Math.sin(performance.now() * 0.008) * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, 17.5, 0, Math.PI * 2);
      ctx.strokeStyle = SCREW_PALETTE[screw.color].light;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.drawImage(sprite, -16, -16, 32, 32);

    // Ice-Locked Screw overlay (`screw_ice_overlay.png`)
    if (screw.iceLevel > 0) {
      const iceSprite =
        screw.iceLevel >= 2 ? this.sprites.bakedIceFull : this.sprites.bakedIceCracked;
      ctx.drawImage(iceSprite, -20, -20, 40, 40);
    }

    ctx.restore();
  }

  public getDebugAccessibleScrewPosition(): { x: number; y: number } | null {
    const match = this.screws.find(
      (s) =>
        !s.removed &&
        !s.blocked &&
        s.iceLevel === 0 &&
        findMatchingChestIndex(this.activeChests, s.color) !== -1
    );
    const fallback = this.screws.find((s) => !s.removed && !s.blocked && s.iceLevel === 0);
    const chosen = match ?? fallback;
    return chosen ? { x: chosen.worldX, y: chosen.worldY } : null;
  }

  public emitHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 160) return;
    this.lastHudEmit = now;

    const screwsRemaining = this.screws.filter((s) => !s.removed).length;
    this.callbacks.onHudUpdate({
      levelId: this.level.levelId,
      chests: this.activeChests.map((c) => ({ ...c })),
      remainingChestsCount: this.chestQueue.length,
      bufferHoles: this.bufferHoles.map((h) => ({ ...h })),
      screwsRemaining,
      totalScrews: this.level.totalScrews,
      bossHp: this.bossHp,
      bossMaxHp: this.level.bossMaxHp,
      bossHitFlash: this.bossHitFlash,
      hammerAimMode: this.hammerAimMode,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      bufferPeakUsed: this.bufferPeakUsed,
    });
  }

  public destroy(): void {
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
  }
}
