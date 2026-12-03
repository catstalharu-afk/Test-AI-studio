import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DASH_SPEED,
  DASH_STAMINA_COST,
  ENEMY_MIN_SEPARATION,
  PLAYER_HEIGHT,
} from '../config/constants';
import { createTestDummies, TEST_MAP } from '../data/testMap';
import {
  createInitialPlayer,
  findNearestInteractable,
  PlayerPhysicsInput,
  stepDummiesPhysics,
  stepPlayerPhysics,
} from './physics';

const IDLE_INPUT: PlayerPhysicsInput = {
  moveX: 0,
  jumpHeld: false,
  jumpReleased: false,
  jumpBuffered: false,
  dropThroughRequested: false,
  dashPressed: false,
};

test('full held jump from ground lands solidly on Tier 1 one-way platform (y = 595)', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  // Position underneath p1_dock_west (x: 390..670, y: 595)
  player.x = 460;
  player.y = TEST_MAP.groundY - PLAYER_HEIGHT;

  const dt = 1 / 60;
  let landedOnTier1 = false;

  for (let frame = 0; frame < 90; frame++) {
    stepPlayerPhysics(
      player,
      {
        ...IDLE_INPUT,
        jumpHeld: true,
        jumpBuffered: frame === 0,
      },
      TEST_MAP,
      dt
    );
    if (player.grounded && player.standingPlatformId === 'p1_dock_west') {
      landedOnTier1 = true;
      break;
    }
  }

  assert.equal(landedOnTier1, true);
  assert.equal(player.y + player.height, 595);
});

test('full held jump from Tier 1 lands solidly on Tier 2 one-way platform (y = 455)', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  // Stand on p1_ward_walkway right below p2_clue_gallery (x: 1750..2050, y: 455)
  player.x = 1860;
  player.y = 595 - PLAYER_HEIGHT;
  player.grounded = true;
  player.standingPlatformId = 'p1_ward_walkway';

  const dt = 1 / 60;
  let landedOnTier2 = false;

  for (let frame = 0; frame < 90; frame++) {
    stepPlayerPhysics(
      player,
      {
        ...IDLE_INPUT,
        jumpHeld: true,
        jumpBuffered: frame === 0,
      },
      TEST_MAP,
      dt
    );
    if (player.grounded && player.standingPlatformId === 'p2_clue_gallery') {
      landedOnTier2 = true;
      break;
    }
  }

  assert.equal(landedOnTier2, true);
  assert.equal(player.y + player.height, 455);
});

test('early jump release cuts upward velocity for variable jump height', () => {
  const dt = 1 / 60;

  const shortHopPlayer = createInitialPlayer(TEST_MAP.groundY);
  shortHopPlayer.x = 120;
  let minShortY = shortHopPlayer.y;
  for (let f = 0; f < 45; f++) {
    stepPlayerPhysics(
      shortHopPlayer,
      {
        ...IDLE_INPUT,
        jumpHeld: f < 4,
        jumpBuffered: f === 0,
        jumpReleased: f === 4,
      },
      TEST_MAP,
      dt
    );
    minShortY = Math.min(minShortY, shortHopPlayer.y);
  }

  const fullJumpPlayer = createInitialPlayer(TEST_MAP.groundY);
  fullJumpPlayer.x = 120;
  let minFullY = fullJumpPlayer.y;
  for (let f = 0; f < 45; f++) {
    stepPlayerPhysics(
      fullJumpPlayer,
      {
        ...IDLE_INPUT,
        jumpHeld: true,
        jumpBuffered: f === 0,
      },
      TEST_MAP,
      dt
    );
    minFullY = Math.min(minFullY, fullJumpPlayer.y);
  }

  const shortHeight = TEST_MAP.groundY - PLAYER_HEIGHT - minShortY;
  const fullHeight = TEST_MAP.groundY - PLAYER_HEIGHT - minFullY;
  assert.ok(fullHeight - shortHeight > 60, `Expected full (${fullHeight}) >> short (${shortHeight})`);
});

test('S + Space drops through 1-way platform without jumping, and never falls through groundY', () => {
  const dt = 1 / 60;
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.x = 460;
  player.y = 595 - PLAYER_HEIGHT;
  player.grounded = true;
  player.standingPlatformId = 'p1_dock_west';

  const events = stepPlayerPhysics(
    player,
    {
      ...IDLE_INPUT,
      dropThroughRequested: true,
    },
    TEST_MAP,
    dt
  );

  assert.equal(events.droppedThrough, true);
  assert.equal(events.jumped, false);
  assert.ok(player.vy > 0, 'Player should move downward on drop-through');

  // Step until landing on main groundY
  for (let f = 0; f < 60; f++) {
    stepPlayerPhysics(player, IDLE_INPUT, TEST_MAP, dt);
  }
  assert.equal(player.grounded, true);
  assert.equal(player.y + player.height, TEST_MAP.groundY);

  // Attempting drop-through on main groundY must NEVER pass below groundY
  for (let f = 0; f < 20; f++) {
    stepPlayerPhysics(
      player,
      {
        ...IDLE_INPUT,
        dropThroughRequested: f === 0,
      },
      TEST_MAP,
      dt
    );
    assert.ok(
      player.y + player.height <= TEST_MAP.groundY,
      'Player must never pass below main groundY'
    );
  }
});

test('Coyote time allows jumping briefly after walking off a platform ledge', () => {
  const dt = 1 / 60;
  const player = createInitialPlayer(TEST_MAP.groundY);
  // Right edge of p1_dock_west is 670
  player.x = 665;
  player.y = 595 - PLAYER_HEIGHT;
  player.grounded = true;
  player.standingPlatformId = 'p1_dock_west';

  // Walk off the ledge for 4 frames (~0.066s < 0.10s COYOTE_TIME)
  for (let f = 0; f < 4; f++) {
    stepPlayerPhysics(player, { ...IDLE_INPUT, moveX: 1 }, TEST_MAP, dt);
  }
  assert.equal(player.grounded, false);
  assert.ok(player.coyoteTimer > 0, 'Coyote timer should still be active');

  const jumpEvents = stepPlayerPhysics(
    player,
    { ...IDLE_INPUT, moveX: 1, jumpHeld: true, jumpBuffered: true },
    TEST_MAP,
    dt
  );
  assert.equal(jumpEvents.jumped, true);
  assert.ok(player.vy < 0);
});

test('Dash cancels active attack, locks vy=0, consumes stamina, and moves at DASH_SPEED', () => {
  const dt = 1 / 60;
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.attack.active = true;
  player.attack.phase = 'active';
  player.vy = 180;
  const startStamina = player.stamina;

  const events = stepPlayerPhysics(
    player,
    { ...IDLE_INPUT, moveX: 1, dashPressed: true },
    TEST_MAP,
    dt
  );

  assert.equal(events.dashed, true);
  assert.equal(events.dashCancelledAttack, true);
  assert.equal(player.attack.active, false);
  assert.equal(player.isDashing, true);
  assert.equal(player.vy, 0);
  assert.equal(player.vx, DASH_SPEED);
  assert.equal(player.stamina, startStamina - DASH_STAMINA_COST);
});

test('Patrol dummies never enter SafeZone, separate by >= 28px, and platform dummy stays on bridge', () => {
  const dummies = createTestDummies();
  const dt = 1 / 60;
  const bridge = TEST_MAP.platforms.find((p) => p.id === 'p1_foundry_bridge');
  assert.ok(bridge);

  for (let f = 0; f < 420; f++) {
    stepDummiesPhysics(dummies, TEST_MAP, dt);

    const p1 = dummies[0];
    const p2 = dummies[1];
    const bridgeDummy = dummies[2];

    // SafeZone right boundary is 320
    assert.ok(p1.x >= 320, `Patrol 1 crossed SafeZone at x=${p1.x}`);
    assert.ok(p2.x >= 320, `Patrol 2 crossed SafeZone at x=${p2.x}`);

    // Minimum separation between ground patrols
    const edgeGap = Math.abs(p2.x + p2.width * 0.5 - (p1.x + p1.width * 0.5)) - (p1.width + p2.width) * 0.5;
    assert.ok(
      edgeGap >= ENEMY_MIN_SEPARATION - 1,
      `Patrol dummies overlapped or closer than 28px: gap=${edgeGap}`
    );

    // Bridge dummy never falls off p1_foundry_bridge
    assert.ok(bridgeDummy.x >= bridge.x, 'Bridge dummy fell off left edge');
    assert.ok(
      bridgeDummy.x + bridgeDummy.width <= bridge.x + bridge.width,
      'Bridge dummy fell off right edge'
    );
    assert.equal(bridgeDummy.y + bridgeDummy.height, bridge.y);
  }
});

test('Interact detection triggers within 90px of Field NPC and Tier 2 Clue', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);

  // Far away inside SafeZone -> null
  assert.equal(findNearestInteractable(player, TEST_MAP), null);

  // Stand beside Lão Hàn (x: 1600, y: 740)
  player.x = 1565;
  player.y = TEST_MAP.groundY - PLAYER_HEIGHT;
  const npcPrompt = findNearestInteractable(player, TEST_MAP);
  assert.ok(npcPrompt);
  assert.equal(npcPrompt.kind, 'npc');
  assert.equal(npcPrompt.actionText, 'Nói chuyện');

  // Stand beside Tier 2 Clue (x: 1880, y: 455)
  player.x = 1865;
  player.y = 455 - PLAYER_HEIGHT;
  const cluePrompt = findNearestInteractable(player, TEST_MAP);
  assert.ok(cluePrompt);
  assert.equal(cluePrompt.kind, 'interactable');
  assert.equal(cluePrompt.actionText, 'Điều tra');
});
