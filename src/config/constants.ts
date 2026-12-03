export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const DT_MAX = 0.05;

export const GRAVITY = 1950;
export const MAX_FALL_SPEED = 1150;

export const MOVE_SPEED = 360;
export const GROUND_ACCEL = 2800;
export const GROUND_DECEL = 2600;
export const AIR_ACCEL = 1900;
export const AIR_DECEL = 900;

export const JUMP_VELOCITY = -860;
export const JUMP_CUT_MULTIPLIER = 0.55;
export const JUMP_CUT_MIN_VY = -200;

export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER_TIME = 0.12;
export const ATTACK_BUFFER_TIME = 0.12;

export const DROP_THROUGH_DURATION = 0.18;
export const ONE_WAY_SNAP_TOLERANCE = 10;

export const DASH_SPEED = 860;
export const DASH_DURATION = 0.18;
export const DASH_COOLDOWN = 0.75;
export const DASH_STAMINA_COST = 25;
export const DASH_IFRAMES = 0.2;
export const DASH_AFTERIMAGE_INTERVAL = 0.035;
export const DASH_AFTERIMAGE_LIFE = 0.22;

export const POST_HIT_IFRAMES = 0.55;
export const ENEMY_MIN_SEPARATION = 28;

export const HITSTOP_LIGHT = 0.022;
export const HITSTOP_HEAVY = 0.06;
export const TELEGRAPH_GLINT_LEAD_TIME = 0.12;
export const PLAYER_VISUAL_SCALE = 1.14;

export const WARNING_COLORS = {
  damage: '#EF4444',
  corruption: '#A855F7',
  weakpoint: '#F59E0B',
  mechanism: '#06B6D4',
} as const;

export const PLAYER_WIDTH = 34;
export const PLAYER_HEIGHT = 60;
export const PLAYER_SPAWN_X = 120;
export const PLAYER_MAX_HP = 120;
export const PLAYER_MAX_MP = 80;
export const PLAYER_MAX_STAMINA = 100;
export const STAMINA_REGEN_RATE = 34;
export const STAMINA_REGEN_DELAY = 0.45;

export const ATTACK_WINDUP_DURATION = 0.06;
export const ATTACK_ACTIVE_DURATION = 0.1;
export const ATTACK_RECOVERY_DURATION = 0.17;
export const ATTACK_REACH = 74;
export const ATTACK_HEIGHT = 48;
export const ATTACK_LIGHT_DAMAGE = 22;
export const ATTACK_HEAVY_DAMAGE = 34;
export const ATTACK_LIGHT_KNOCKBACK = 210;
export const ATTACK_HEAVY_KNOCKBACK = 340;
export const ATTACK_STAMINA_COST = 8;

export const INTERACT_RANGE = 90;

export const LANTERN_HP_REGEN = 28;
export const LANTERN_MP_REGEN = 24;
export const LANTERN_STAMINA_REGEN = 55;
export const LANTERN_CORRUPTION_CLEANSE = 18;

export const PLAYER_MAX_RESOLVE = 100;
export const RESOLVE_ON_HIT = 6;
export const MP_ON_HIT = 4;
export const KATANA_MAX_INTENT = 3;
export const KATANA_WAVE_RANGE = 190;
export const KATANA_WAVE_SPEED = 640;
export const KATANA_WAVE_DMG_BONUS = 0.4;
export const DUALBLADES_BLOOD_BURST_MP = 12;

export const COMBO_RESET_WINDOW = 0.45;
export const AIR_HANG_MAX_VY = 70;
export const PLUNGE_VELOCITY = 1150;
export const PLUNGE_SHOCKWAVE_RADIUS = 115;

export const STAGGER_STUN_DURATION = 3.0;
export const STAGGER_VULN_BONUS = 0.3;
export const STAGGER_CORRUPTION_REDUCE = 20;

export const CORRUPTION_FRENZY_MIN = 50;
export const CORRUPTION_FRENZY_ATK_BONUS = 0.2;
export const CORRUPTION_FRENZY_DEF_PENALTY = 0.15;
export const CORRUPTION_LOST_HP_LOSS = 0.2;
export const CORRUPTION_LOST_STUN = 0.85;
export const CORRUPTION_LOST_RESET = 40;

export const PERFECT_DASH_ICD = 3.0;
export const PERFECT_DASH_SLOWMO_DURATION = 0.12;
export const PERFECT_DASH_SLOWMO_SCALE = 0.22;
export const PERFECT_DASH_CORRUPTION_REDUCE = 10;
export const PERFECT_DASH_STAMINA_RESTORE = 35;
export const PERFECT_DASH_RESOLVE_GAIN = 18;
export const PERFECT_DASH_EMPOWER_DURATION = 2.5;
export const PERFECT_DASH_EMPOWER_DMG = 0.35;
export const PERFECT_DASH_EMPOWER_STAGGER = 2.0;

export const DUMMY_GROUND_TELEGRAPH_CD = 3.5;
export const DUMMY_GROUND_WINDUP = 0.55;
export const DUMMY_GROUND_ACTIVE = 0.18;
export const DUMMY_GROUND_SLASH_DMG = 16;
export const DUMMY_AERIAL_TELEGRAPH_CD = 4.5;
export const DUMMY_AERIAL_WINDUP = 0.65;
export const DUMMY_ORB_SPEED = 215;
export const DUMMY_ORB_CORRUPTION = 22;
export const DUMMY_ORB_DAMAGE = 8;

export const CAMERA_LOOKAHEAD = 60;
export const CAMERA_LERP_SPEED = 7.5;
export const CAMERA_LERP_X = 8.5;
export const CAMERA_LERP_Y = 4.5;
export const CAMERA_VERTICAL_DEADZONE = 140;
export const CAMERA_ZOOM_DEFAULT = 1.0;
export const CAMERA_ZOOM_MIN = 0.75;
export const CAMERA_ZOOM_MAX = 1.15;
export const CAMERA_SHAKE_DECAY = 2.8;
export const CAMERA_SHAKE_MAX_OFFSET = 14;

export const PARALLAX_SKY = { x: 0.02, y: 0.0 } as const;
export const PARALLAX_FAR = { x: 0.15, y: 0.18 } as const;
export const PARALLAX_MID = { x: 0.42, y: 0.45 } as const;
export const PARALLAX_BASE_EXTEND = 260;

export const HUD_SYNC_INTERVAL = 0.06;
export const PARTICLE_POOL_SIZE = 240;
export const DUMMY_KNOCKBACK_DECAY = 1400;
export const DUMMY_CONTACT_DAMAGE = 12;
export const DUMMY_RESPAWN_DELAY = 2.6;
