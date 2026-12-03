import { ATTACK_BUFFER_TIME, JUMP_BUFFER_TIME } from '../config/constants';

export interface InputFrame {
  moveX: number;
  upHeld: boolean;
  downHeld: boolean;
  jumpHeld: boolean;
  jumpReleased: boolean;
  jumpBuffered: boolean;
  dropThroughRequested: boolean;
  dashPressed: boolean;
  attackBuffered: boolean;
  interactPressed: boolean;
  confirmPressed: boolean;
  cancelPressed: boolean;
  toggleDevPressed: boolean;
  toggleSkillModalPressed: boolean;
  skillSlotPressed: 0 | 1 | 2 | 3 | null;
}

const PREVENT_SCROLL_CODES = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

export class InputManager {
  private heldCodes = new Set<string>();
  private jumpBufferTimer = 0;
  private attackBufferTimer = 0;
  private jumpReleasedThisFrame = false;
  private jumpReleaseArmed = false;
  private dropThroughPressedThisFrame = false;
  private dashPressedThisFrame = false;
  private interactPressedThisFrame = false;
  private confirmPressedThisFrame = false;
  private cancelPressedThisFrame = false;
  private toggleDevPressedThisFrame = false;
  private toggleSkillModalPressedThisFrame = false;
  private skillSlotPressedThisFrame: 0 | 1 | 2 | 3 | null = null;

  private canvas: HTMLCanvasElement | null = null;
  private onUserGesture: (() => void) | null = null;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onWindowBlurBound: () => void;
  private onVisibilityChangeBound: () => void;

  constructor() {
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseDownBound = this.handleMouseDown.bind(this);
    this.onWindowBlurBound = this.clearAll.bind(this);
    this.onVisibilityChangeBound = () => {
      if (document.hidden) {
        this.clearAll();
      }
    };
  }

  attach(canvas: HTMLCanvasElement, onUserGesture?: () => void): void {
    this.canvas = canvas;
    this.onUserGesture = onUserGesture ?? null;
    window.addEventListener('keydown', this.onKeyDownBound, { passive: false });
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);
    canvas.addEventListener('mousedown', this.onMouseDownBound);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);
    if (this.canvas) {
      this.canvas.removeEventListener('mousedown', this.onMouseDownBound);
      this.canvas = null;
    }
    this.clearAll();
  }

  clearAll(): void {
    this.heldCodes.clear();
    this.jumpBufferTimer = 0;
    this.attackBufferTimer = 0;
    this.jumpReleasedThisFrame = false;
    this.jumpReleaseArmed = false;
    this.dropThroughPressedThisFrame = false;
    this.dashPressedThisFrame = false;
    this.interactPressedThisFrame = false;
    this.confirmPressedThisFrame = false;
    this.cancelPressedThisFrame = false;
    this.toggleDevPressedThisFrame = false;
    this.toggleSkillModalPressedThisFrame = false;
    this.skillSlotPressedThisFrame = null;
  }

  private isDownHeld(): boolean {
    return this.heldCodes.has('KeyS') || this.heldCodes.has('ArrowDown');
  }

  private isJumpKey(code: string): boolean {
    return code === 'Space' || code === 'ArrowUp';
  }

  private handleKeyDown(e: KeyboardEvent): void {
    this.onUserGesture?.();
    const target = e.target as HTMLElement | null;
    const isRangeOrInput =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT');

    if (PREVENT_SCROLL_CODES.has(e.code) && !isRangeOrInput) {
      e.preventDefault();
    }

    if (e.code === 'F9' || e.key === 'F9') {
      e.preventDefault();
      if (!e.repeat) {
        this.toggleDevPressedThisFrame = true;
      }
      return;
    }

    if (isRangeOrInput) {
      return;
    }

    const wasHeld = this.heldCodes.has(e.code);
    this.heldCodes.add(e.code);

    if (wasHeld || e.repeat) {
      return;
    }

    if (e.code === 'Space' && this.isDownHeld()) {
      this.dropThroughPressedThisFrame = true;
      this.jumpBufferTimer = 0;
      this.jumpReleaseArmed = false;
      return;
    }

    if (this.isJumpKey(e.code)) {
      this.jumpBufferTimer = JUMP_BUFFER_TIME;
      this.jumpReleaseArmed = true;
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
      this.dashPressedThisFrame = true;
    } else if (e.code === 'KeyJ') {
      this.attackBufferTimer = ATTACK_BUFFER_TIME;
    } else if (e.code === 'KeyF') {
      this.interactPressedThisFrame = true;
    } else if (e.code === 'KeyV' || e.key === 'v' || e.key === 'V') {
      this.toggleSkillModalPressedThisFrame = true;
    } else if (e.code === 'Digit1' || e.code === 'Numpad1' || e.key === '1') {
      this.skillSlotPressedThisFrame = 0;
    } else if (e.code === 'Digit2' || e.code === 'Numpad2' || e.key === '2') {
      this.skillSlotPressedThisFrame = 1;
    } else if (e.code === 'Digit3' || e.code === 'Numpad3' || e.key === '3') {
      this.skillSlotPressedThisFrame = 2;
    } else if (e.code === 'Digit4' || e.code === 'Numpad4' || e.key === '4') {
      this.skillSlotPressedThisFrame = 3;
    } else if (e.code === 'Enter' || e.key === 'Enter') {
      this.confirmPressedThisFrame = true;
    } else if (e.code === 'Escape' || e.key === 'Escape') {
      this.cancelPressedThisFrame = true;
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const wasHeld = this.heldCodes.has(e.code);
    this.heldCodes.delete(e.code);
    if (wasHeld && this.isJumpKey(e.code) && this.jumpReleaseArmed) {
      const stillHoldingJump =
        this.heldCodes.has('Space') ||
        this.heldCodes.has('ArrowUp');
      if (!stillHoldingJump) {
        this.jumpReleasedThisFrame = true;
        this.jumpReleaseArmed = false;
      }
    }
  }

  private handleMouseDown(e: MouseEvent): void {
    this.onUserGesture?.();
    if (e.button === 0) {
      this.attackBufferTimer = ATTACK_BUFFER_TIME;
    }
  }

  tickTimers(dt: number): void {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
    if (this.attackBufferTimer > 0) {
      this.attackBufferTimer = Math.max(0, this.attackBufferTimer - dt);
    }
  }

  consumeJumpBuffer(): void {
    this.jumpBufferTimer = 0;
  }

  consumeAttackBuffer(): void {
    this.attackBufferTimer = 0;
  }

  sampleFrame(): InputFrame {
    const left = this.heldCodes.has('KeyA') || this.heldCodes.has('ArrowLeft');
    const right = this.heldCodes.has('KeyD') || this.heldCodes.has('ArrowRight');
    const moveX = (right ? 1 : 0) - (left ? 1 : 0);
    const jumpHeld =
      this.heldCodes.has('Space') ||
      this.heldCodes.has('ArrowUp');

    const frame: InputFrame = {
      moveX,
      upHeld: this.heldCodes.has('KeyW'),
      downHeld: this.isDownHeld(),
      jumpHeld,
      jumpReleased: this.jumpReleasedThisFrame,
      jumpBuffered: this.jumpBufferTimer > 0,
      dropThroughRequested: this.dropThroughPressedThisFrame,
      dashPressed: this.dashPressedThisFrame,
      attackBuffered: this.attackBufferTimer > 0,
      interactPressed: this.interactPressedThisFrame,
      confirmPressed: this.confirmPressedThisFrame,
      cancelPressed: this.cancelPressedThisFrame,
      toggleDevPressed: this.toggleDevPressedThisFrame,
      toggleSkillModalPressed: this.toggleSkillModalPressedThisFrame,
      skillSlotPressed: this.skillSlotPressedThisFrame,
    };

    // Reset single-frame edge triggers
    this.jumpReleasedThisFrame = false;
    this.dropThroughPressedThisFrame = false;
    this.dashPressedThisFrame = false;
    this.interactPressedThisFrame = false;
    this.confirmPressedThisFrame = false;
    this.cancelPressedThisFrame = false;
    this.toggleDevPressedThisFrame = false;
    this.toggleSkillModalPressedThisFrame = false;
    this.skillSlotPressedThisFrame = null;

    return frame;
  }
}
