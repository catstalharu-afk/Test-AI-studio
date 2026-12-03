import * as C from '../config/constants';
import {
  CameraState,
  MapDef,
  NearbyPrompt,
  Platform,
  PlayerState,
  Rect,
  RestLantern,
  SafeZone,
  TestDummy,
} from '../types/core';
import { getStatusSpeedMult } from './statusEngine';

export interface PlayerPhysicsInput {
  moveX: number;
  jumpHeld: boolean;
  jumpReleased: boolean;
  jumpBuffered: boolean;
  dropThroughRequested: boolean;
  dashPressed: boolean;
}

export interface PlayerStepEvents {
  jumped: boolean;
  landed: boolean;
  landSpeed: number;
  droppedThrough: boolean;
  dashed: boolean;
  dashCancelledAttack: boolean;
  dashCancelledSkill: boolean;
  spawnAfterimage: boolean;
  consumedJumpBuffer: boolean;
  dashBecameReady: boolean;
}

const jumpCutConsumed = new WeakSet<PlayerState>();
const cameraVerticalTrackers = new WeakMap<CameraState, { anchorFeetY: number }>();

export function createInitialPlayer(groundY: number): PlayerState {
  return {
    x: C.PLAYER_SPAWN_X,
    y: groundY - C.PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: C.PLAYER_WIDTH,
    height: C.PLAYER_HEIGHT,
    facing: 1,
    grounded: true,
    standingPlatformId: null,
    coyoteTimer: C.COYOTE_TIME,
    dropThroughTimer: 0,
    isDashing: false,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: 1,
    airDashUsed: false,
    airHitBounces: 0,
    dashReadyFlashTimer: 0,
    lungeVx: 0,
    afterimageTimer: 0,
    invulnTimer: 0,
    hitFlashTimer: 0,
    hp: C.PLAYER_MAX_HP,
    maxHp: C.PLAYER_MAX_HP,
    mp: C.PLAYER_MAX_MP,
    maxMp: C.PLAYER_MAX_MP,
    stamina: C.PLAYER_MAX_STAMINA,
    maxStamina: C.PLAYER_MAX_STAMINA,
    staminaRegenDelay: 0,
    corruption: 0,
    resolve: 0,
    maxResolve: C.PLAYER_MAX_RESOLVE,
    weapon: 'katana',
    weaponRarity: 2,
    weaponEnhance: 0,
    swordIntent: 0,
    maxSwordIntent: C.KATANA_MAX_INTENT,
    perfectDashCooldown: 0,
    perfectDashEmpowerTimer: 0,
    corruptionStunTimer: 0,
    lostControlFlashTimer: 0,
    fortifyTimer: 0,
    mpRegenBoostTimer: 0,
    guaranteedCritTimer: 0,
    activeSkillCast: null,
    statuses: [],
    inSafeZone: true,
    inLanternZone: false,
    attack: {
      active: false,
      phase: 'none',
      kind: 'ground',
      timer: 0,
      elapsed: 0,
      totalDuration: 0,
      facing: 1,
      comboStep: 0,
      comboResetTimer: 0,
      comboRecoveryTimer: 0,
      airComboCount: 0,
      plungeActive: false,
      hitIds: [],
      hitbox: null,
    },
    squashX: 1,
    squashY: 1,
    walkPhase: 0,
    cloakSway: 0,
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function isPointInSafeZone(centerX: number, safeZones: SafeZone[]): boolean {
  for (let i = 0; i < safeZones.length; i++) {
    const z = safeZones[i];
    if (centerX >= z.x && centerX <= z.x + z.width) return true;
  }
  return false;
}

export function findActiveLantern(
  centerX: number,
  centerY: number,
  lanterns: RestLantern[]
): RestLantern | null {
  for (let i = 0; i < lanterns.length; i++) {
    const l = lanterns[i];
    const dx = centerX - l.x;
    const dy = centerY - (l.y - 42);
    if (dx * dx + dy * dy <= l.radius * l.radius) return l;
  }
  return null;
}

export function moveToward(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

/**
 * Strict 4-condition One-Way Platform landing:
 * 1) vy >= 0  2) prevBottom <= platform.y + 10  3) newBottom >= platform.y  4) dropThroughTimer <= 0
 */
export function resolveOneWayPlatformLanding(
  entityX: number,
  entityWidth: number,
  prevBottom: number,
  newBottom: number,
  vy: number,
  dropThroughTimer: number,
  platforms: Platform[]
): Platform | null {
  if (vy < 0 || dropThroughTimer > 0) return null;

  let best: Platform | null = null;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (!p.oneWay) continue;
    if (entityX + entityWidth <= p.x + 2 || entityX >= p.x + p.width - 2) continue;

    if (prevBottom <= p.y + C.ONE_WAY_SNAP_TOLERANCE && newBottom >= p.y) {
      if (!best || p.y < best.y) best = p;
    }
  }
  return best;
}

export function stepPlayerPhysics(
  player: PlayerState,
  input: PlayerPhysicsInput,
  map: MapDef,
  dt: number,
  dashStaminaCost = C.DASH_STAMINA_COST
): PlayerStepEvents {
  const events: PlayerStepEvents = {
    jumped: false,
    landed: false,
    landSpeed: 0,
    droppedThrough: false,
    dashed: false,
    dashCancelledAttack: false,
    dashCancelledSkill: false,
    spawnAfterimage: false,
    consumedJumpBuffer: false,
    dashBecameReady: false,
  };

  const wasGrounded = player.grounded;
  const prevDashCd = player.dashCooldown;

  // Cooldowns & timers
  player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.dashReadyFlashTimer = Math.max(0, player.dashReadyFlashTimer - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  player.hitFlashTimer = Math.max(0, player.hitFlashTimer - dt);
  if (prevDashCd > 0 && player.dashCooldown <= 0) {
    player.dashReadyFlashTimer = 0.3;
    events.dashBecameReady = true;
  }

  if (player.staminaRegenDelay > 0) {
    player.staminaRegenDelay = Math.max(0, player.staminaRegenDelay - dt);
  } else if (!player.isDashing) {
    player.stamina = Math.min(player.maxStamina, player.stamina + C.STAMINA_REGEN_RATE * dt);
  }

  const isStunned = player.corruptionStunTimer > 0;
  const cast = player.activeSkillCast;
  const skillLockedMove = cast !== null && cast.lockedMovement;
  const canCancelSkill = cast !== null && cast.timer >= cast.dashCancelableAfter;
  const effMoveX = isStunned || player.attack.plungeActive || skillLockedMove ? 0 : input.moveX;
  const speedScale = getStatusSpeedMult(player.statuses) * (cast && !cast.lockedMovement ? 0.62 : 1);

  if (!player.isDashing && effMoveX !== 0) {
    player.facing = effMoveX > 0 ? 1 : -1;
  }

  // Dash initiation: 1 guaranteed Air Dash per jump (resets on land) + instant Dash Cancel
  const blockedByEarlySkill = cast !== null && !canCancelSkill;
  const canAirDash = player.grounded || !player.airDashUsed;
  if (
    !isStunned &&
    !blockedByEarlySkill &&
    canAirDash &&
    input.dashPressed &&
    !player.isDashing &&
    player.dashCooldown <= 0 &&
    player.stamina >= dashStaminaCost
  ) {
    if (player.attack.active || player.attack.plungeActive) {
      Object.assign(player.attack, { active: false, phase: 'none', plungeActive: false, timer: 0, hitbox: null, comboRecoveryTimer: 0 });
      events.dashCancelledAttack = true;
    } else if (player.attack.comboRecoveryTimer > 0) {
      player.attack.comboRecoveryTimer = 0;
    }
    if (canCancelSkill) {
      player.activeSkillCast = null;
      events.dashCancelledSkill = true;
    }
    if (!player.grounded) player.airDashUsed = true;
    player.isDashing = true;
    player.dashTimer = C.DASH_DURATION;
    player.dashCooldown = C.DASH_COOLDOWN;
    player.lungeVx = 0;
    player.dashDir = input.moveX !== 0 ? (input.moveX > 0 ? 1 : -1) : player.facing;
    player.facing = player.dashDir;
    player.invulnTimer = Math.max(player.invulnTimer, C.DASH_IFRAMES);
    player.stamina = Math.max(0, player.stamina - dashStaminaCost);
    player.staminaRegenDelay = C.STAMINA_REGEN_DELAY;
    player.vy = 0;
    player.vx = player.dashDir * C.DASH_SPEED;
    player.afterimageTimer = 0;
    player.squashX = 1.24;
    player.squashY = 0.82;
    events.dashed = true;
    events.spawnAfterimage = true;
  }

  // Drop-through 1-way platform (S + Space): NEVER drops through main groundY
  if (
    !isStunned &&
    input.dropThroughRequested &&
    !player.isDashing &&
    player.grounded &&
    player.standingPlatformId !== null
  ) {
    player.dropThroughTimer = C.DROP_THROUGH_DURATION;
    player.grounded = false;
    player.standingPlatformId = null;
    player.coyoteTimer = 0;
    player.y += 4;
    player.vy = Math.max(player.vy, 95);
    events.droppedThrough = true;
  }

  // Motion integration
  if (player.isDashing) {
    player.dashTimer -= dt;
    player.vx = player.dashDir * C.DASH_SPEED;
    player.vy = 0;
    player.afterimageTimer += dt;
    if (player.afterimageTimer >= C.DASH_AFTERIMAGE_INTERVAL) {
      player.afterimageTimer -= C.DASH_AFTERIMAGE_INTERVAL;
      events.spawnAfterimage = true;
    }
    if (player.dashTimer <= 0) {
      player.isDashing = false;
      player.dashTimer = 0;
      player.vx = player.dashDir * C.MOVE_SPEED * 0.55;
    }
  } else if (player.attack.plungeActive) {
    player.vx = 0;
    player.vy = C.PLUNGE_VELOCITY;
  } else {
    const groundAttacking = player.grounded && player.attack.active && !player.isDashing;
    const attackMoveMult = groundAttacking ? 0.25 : 1;
    const maxGroundAtkVx = C.MOVE_SPEED * speedScale * 0.25;
    const targetVx = effMoveX * C.MOVE_SPEED * speedScale * attackMoveMult;
    const accel =
      effMoveX !== 0 && (Math.sign(effMoveX) === Math.sign(player.vx) || player.vx === 0);
    const rate = player.grounded
      ? accel
        ? C.GROUND_ACCEL
        : C.GROUND_DECEL
      : accel
        ? C.AIR_ACCEL
        : C.AIR_DECEL;
    player.vx = moveToward(player.vx, targetVx, rate * dt);
    if (groundAttacking && Math.abs(player.vx) > maxGroundAtkVx) {
      player.vx = Math.sign(player.vx) * maxGroundAtkVx;
    }

    if (player.grounded) {
      player.coyoteTimer = C.COYOTE_TIME;
      jumpCutConsumed.delete(player);
    } else if (player.coyoteTimer > 0) {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (!isStunned && input.jumpBuffered && !events.droppedThrough && (player.grounded || player.coyoteTimer > 0)) {
      player.vy = C.JUMP_VELOCITY;
      player.grounded = false;
      player.standingPlatformId = null;
      player.coyoteTimer = 0;
      player.squashX = 0.84;
      player.squashY = 1.2;
      jumpCutConsumed.delete(player);
      events.jumped = true;
      events.consumedJumpBuffer = true;
    }

    // Apply JUMP_CUT_MULTIPLIER strictly once per jump upon releasing jump while vy < -200
    if (input.jumpReleased && !jumpCutConsumed.has(player) && player.vy < C.JUMP_CUT_MIN_VY) {
      player.vy *= C.JUMP_CUT_MULTIPLIER;
      jumpCutConsumed.add(player);
    }

    player.vy = Math.min(C.MAX_FALL_SPEED, player.vy + C.GRAVITY * dt);
  }

  // Record prevBottom strictly BEFORE adding vy * dt
  const prevBottom = player.y + player.height;
  const preLandVy = player.vy;
  const standingPlat = player.standingPlatformId
    ? map.platforms.find((p) => p.id === player.standingPlatformId) ?? null
    : null;

  // Integrate horizontal motion + FPS-independent exponential Micro-Lunge (never slides idle player off edge)
  if (effMoveX !== 0 && player.lungeVx !== 0 && Math.sign(effMoveX) !== Math.sign(player.lungeVx)) {
    player.lungeVx = 0;
  }
  let nextX = player.x + (player.vx + player.lungeVx) * dt;
  if (standingPlat && player.grounded && effMoveX === 0 && !player.isDashing && Math.abs(player.lungeVx) > 0.5) {
    const ledgeMin = standingPlat.x + 2;
    const ledgeMax = standingPlat.x + standingPlat.width - player.width - 2;
    if (nextX < ledgeMin || nextX > ledgeMax) {
      nextX = Math.max(ledgeMin, Math.min(ledgeMax, nextX));
      player.lungeVx = 0;
    }
  }
  player.lungeVx *= Math.exp(-16 * dt);
  if (Math.abs(player.lungeVx) < 2) player.lungeVx = 0;

  player.x = Math.max(0, Math.min(map.width - player.width, nextX));
  if (player.x === 0 && player.vx < 0) player.vx = 0;
  if (player.x === map.width - player.width && player.vx > 0) player.vx = 0;

  player.y += player.vy * dt;
  const newBottom = player.y + player.height;

  const landedPlatform = player.isDashing
    ? null
    : resolveOneWayPlatformLanding(
        player.x,
        player.width,
        prevBottom,
        newBottom,
        player.vy,
        player.dropThroughTimer,
        map.platforms
      );

  if (landedPlatform) {
    player.y = landedPlatform.y - player.height;
    player.vy = 0;
    player.grounded = true;
    player.standingPlatformId = landedPlatform.id;
    player.coyoteTimer = C.COYOTE_TIME;
    player.airDashUsed = false;
    player.airHitBounces = 0;
  } else if (player.y + player.height >= map.groundY) {
    // Hard floor clamp: ALWAYS holds regardless of dropThroughTimer
    player.y = map.groundY - player.height;
    player.vy = 0;
    player.grounded = true;
    player.standingPlatformId = null;
    player.coyoteTimer = C.COYOTE_TIME;
    player.airDashUsed = false;
    player.airHitBounces = 0;
  } else {
    player.grounded = false;
    player.standingPlatformId = null;
  }

  if (!wasGrounded && player.grounded && preLandVy > 120) {
    events.landed = true;
    events.landSpeed = preLandVy;
    const impact = Math.min(1, preLandVy / 850);
    player.squashX = 1 + 0.24 * impact;
    player.squashY = 1 - 0.22 * impact;
  }

  // Damped squash/stretch & distance-synced gait
  const damp = Math.min(1, dt * 14);
  player.squashX += (1 - player.squashX) * damp;
  player.squashY += (1 - player.squashY) * damp;
  if (player.grounded && Math.abs(player.vx) > 15) {
    player.walkPhase += Math.abs(player.vx) * dt * 0.045;
  }
  const targetCloak =
    -player.vx * 0.035 + (player.grounded ? 0 : Math.max(-10, Math.min(10, player.vy * 0.015)));
  player.cloakSway += (targetCloak - player.cloakSway) * Math.min(1, dt * 10);

  const cx = player.x + player.width * 0.5;
  const cy = player.y + player.height * 0.5;
  player.inSafeZone = isPointInSafeZone(cx, map.safeZones);
  player.inLanternZone = findActiveLantern(cx, cy, map.lanterns) !== null;

  return events;
}

export function stepDummiesPhysics(dummies: TestDummy[], map: MapDef, dt: number): void {
  const safeRight = map.safeZones.reduce((max, z) => Math.max(max, z.x + z.width), 0);

  for (let i = 0; i < dummies.length; i++) {
    const d = dummies[i];
    d.hitFlashTimer = Math.max(0, d.hitFlashTimer - dt);
    d.squashTimer = Math.max(0, d.squashTimer - dt);
    d.hitTilt += (0 - d.hitTilt) * Math.min(1, dt * 18);

    if (d.hp <= 0) {
      d.respawnTimer -= dt;
      if (d.respawnTimer <= 0) {
        d.hp = d.maxHp;
        d.stagger = d.maxStagger;
        d.stunTimer = 0;
        d.statuses = [];
        d.knockbackX = 0;
        d.hitFlashTimer = 0;
        d.squashTimer = 0;
        d.hitTilt = 0;
      }
      continue;
    }

    d.knockbackX =
      Math.abs(d.knockbackX) > 1 ? moveToward(d.knockbackX, 0, C.DUMMY_KNOCKBACK_DECAY * dt) : 0;

    let minX = Math.max(d.patrolMinX, safeRight + 4);
    let maxX = Math.min(d.patrolMaxX, map.width - d.width - 16);

    if (d.type === 'ground') {
      const plat = map.platforms.find((p) => p.id === d.homePlatformId);
      if (plat) {
        minX = plat.x + 8;
        maxX = plat.x + plat.width - d.width - 8;
        d.y = plat.y - d.height;
      } else {
        d.y = map.groundY - d.height;
      }
    } else if (d.type === 'patrol') {
      d.y = map.groundY - d.height;
    } else {
      const speedMult = getStatusSpeedMult(d.statuses);
      if (d.stunTimer <= 0) d.hoverPhase += dt * 2.6 * speedMult;
      d.y = d.baseY + Math.sin(d.hoverPhase) * 16;
    }

    const activeMoveVx =
      d.stunTimer > 0 || d.telegraph.phase === 'windup' || d.telegraph.phase === 'active'
        ? 0
        : d.vx * getStatusSpeedMult(d.statuses);
    d.x += (activeMoveVx + d.knockbackX) * dt;
    if (d.x <= minX) {
      d.x = minX;
      d.vx = Math.abs(d.vx);
      d.facing = 1;
      if (d.knockbackX < 0) d.knockbackX = 0;
    } else if (d.x >= maxX) {
      d.x = maxX;
      d.vx = -Math.abs(d.vx);
      d.facing = -1;
      if (d.knockbackX > 0) d.knockbackX = 0;
    } else if (activeMoveVx !== 0) {
      d.facing = activeMoveVx > 0 ? 1 : -1;
    }
  }

  // Enforce ENEMY_MIN_SEPARATION (28px) on same tier without crossing SafeZone
  for (let i = 0; i < dummies.length; i++) {
    const a = dummies[i];
    if (a.hp <= 0) continue;
    for (let j = i + 1; j < dummies.length; j++) {
      const b = dummies[j];
      if (b.hp <= 0 || Math.abs(a.y + a.height - (b.y + b.height)) >= 24) continue;

      const dx = b.x + b.width * 0.5 - (a.x + a.width * 0.5);
      const minDist = (a.width + b.width) * 0.5 + C.ENEMY_MIN_SEPARATION;
      if (Math.abs(dx) < minDist) {
        const pushDir = dx >= 0 ? 1 : -1;
        const overlap = (minDist - Math.abs(dx)) * 0.5;
        a.x -= pushDir * overlap;
        b.x += pushDir * overlap;

        if (a.type === 'patrol' && a.x < safeRight + 4) {
          b.x += safeRight + 4 - a.x;
          a.x = safeRight + 4;
        }
        if (b.type === 'patrol' && b.x < safeRight + 4) {
          a.x += safeRight + 4 - b.x;
          b.x = safeRight + 4;
        }
        if (a.vx * pushDir > 0) {
          a.vx = -a.vx;
          a.facing = a.vx >= 0 ? 1 : -1;
        }
        if (b.vx * pushDir < 0) {
          b.vx = -b.vx;
          b.facing = b.vx >= 0 ? 1 : -1;
        }
      }
    }
  }
}

export function findNearestInteractable(player: PlayerState, map: MapDef): NearbyPrompt | null {
  const px = player.x + player.width * 0.5;
  const py = player.y + player.height * 0.5;
  let best: NearbyPrompt | null = null;
  let bestDistSq = C.INTERACT_RANGE * C.INTERACT_RANGE;

  for (let i = 0; i < map.npcs.length; i++) {
    const n = map.npcs[i];
    const dSq = (px - n.x) ** 2 + (py - (n.y - 32)) ** 2;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      best = { id: n.id, x: n.x, y: n.y - 84, actionText: 'Nói chuyện', targetName: n.name, kind: 'npc' };
    }
  }
  for (let i = 0; i < map.interactables.length; i++) {
    const it = map.interactables[i];
    const dSq = (px - it.x) ** 2 + (py - (it.y - 20)) ** 2;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      best = { id: it.id, x: it.x, y: it.y - 60, actionText: 'Điều tra', targetName: it.label, kind: 'interactable' };
    }
  }
  return best;
}

function targetCamYForSurface(
  feetY: number,
  map: MapDef,
  baseCamY: number,
  minY: number,
  maxY: number
): number {
  const elevation = Math.max(0, map.groundY - feetY);
  if (elevation <= 4) return baseCamY;
  const lift = Math.max(0, elevation - 30) * 0.72;
  return Math.max(minY, Math.min(maxY, baseCamY - lift));
}

export function stepCamera(camera: CameraState, player: PlayerState, map: MapDef, dt: number): void {
  camera.zoomPunch = camera.zoomPunch > 0 ? Math.max(0, camera.zoomPunch - (0.028 / 0.09) * dt) : 0;
  camera.zoom += (camera.targetZoom - camera.zoom) * Math.min(1, dt * 8);
  const effZoom = camera.zoom + camera.zoomPunch;

  const viewW = C.LOGICAL_WIDTH / effZoom;
  const viewH = C.LOGICAL_HEIGHT / effZoom;
  const targetX = player.x + player.width * 0.5 + player.facing * C.CAMERA_LOOKAHEAD;
  const playerFeetY = player.y + player.height;

  const maxX = Math.max(0, map.width - viewW);
  const baseCamY = Math.max(0, map.height - viewH);
  const minY = Math.min(0, map.height - viewH);
  const maxY = baseCamY;

  let tracker = cameraVerticalTrackers.get(camera);
  if (!tracker) {
    tracker = { anchorFeetY: player.grounded ? playerFeetY : map.groundY };
    cameraVerticalTrackers.set(camera, tracker);
  }

  let desiredY: number;
  if (player.grounded) {
    tracker.anchorFeetY = playerFeetY;
    desiredY = targetCamYForSurface(playerFeetY, map, baseCamY, minY, maxY);
  } else {
    const anchorTargetY = targetCamYForSurface(tracker.anchorFeetY, map, baseCamY, minY, maxY);
    const deadzoneTop = tracker.anchorFeetY - C.CAMERA_VERTICAL_DEADZONE;
    const deadzoneBottom = tracker.anchorFeetY + 70;
    if (playerFeetY < deadzoneTop) {
      const excessUp = deadzoneTop - playerFeetY;
      desiredY = Math.max(minY, Math.min(maxY, anchorTargetY - excessUp * 0.65));
    } else if (playerFeetY > deadzoneBottom) {
      const fallFeetY = Math.min(map.groundY, playerFeetY);
      desiredY = targetCamYForSurface(fallFeetY, map, baseCamY, minY, maxY);
    } else {
      desiredY = anchorTargetY;
    }
  }

  const desiredX = Math.max(0, Math.min(maxX, targetX - viewW * 0.5));
  const alphaX = 1 - Math.exp(-C.CAMERA_LERP_X * dt);
  const alphaY = 1 - Math.exp(-C.CAMERA_LERP_Y * dt);

  camera.x = Math.max(0, Math.min(maxX, camera.x + (desiredX - camera.x) * alphaX));
  camera.y = Math.max(minY, Math.min(maxY, camera.y + (desiredY - camera.y) * alphaY));

  if (camera.shakeTrauma > 0) {
    camera.shakeTrauma = Math.max(0, camera.shakeTrauma - C.CAMERA_SHAKE_DECAY * dt);
    const power = camera.shakeTrauma * camera.shakeTrauma * C.CAMERA_SHAKE_MAX_OFFSET;
    camera.shakeOffsetX = (Math.random() * 2 - 1) * power;
    camera.shakeOffsetY = (Math.random() * 2 - 1) * power;
  } else {
    camera.shakeOffsetX = 0;
    camera.shakeOffsetY = 0;
  }
}
