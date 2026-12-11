import { sound } from './audio';

/**
 * Enables free-form dragging for stickers/gadgets while preserving their base rotation
 * and suppressing accidental click handlers after a real drag gesture.
 */
export class DraggableSystem {
  private activeEl: HTMLElement | null = null;
  private trackedElements: HTMLElement[] = [];
  private startX = 0;
  private startY = 0;
  private origTranslateX = 0;
  private origTranslateY = 0;
  private baseTransform = '';
  private isDragging = false;
  private hasMoved = false;
  private zIndexCounter = 100;

  init(): void {
    const items = document.querySelectorAll<HTMLElement>('[data-draggable="true"], .draggable-asset');
    this.trackedElements = Array.from(items);

    this.trackedElements.forEach((el, index) => {
      el.setAttribute('data-drag-id', `drag-${index}`);
      el.style.cursor = 'grab';
      el.style.userSelect = 'none';
      el.style.touchAction = 'none';

      el.addEventListener('mousedown', (e) => this.onDragStart(e, el));
      el.addEventListener('touchstart', (e) => this.onDragStart(e, el), { passive: false });

      // Suppress click event if user just finished dragging > 5px
      el.addEventListener(
        'click',
        (e) => {
          if (el.dataset.justDragged === 'true') {
            e.stopImmediatePropagation();
            e.preventDefault();
          }
        },
        true
      );
    });

    window.addEventListener('mousemove', (e) => this.onDragMove(e));
    window.addEventListener('mouseup', () => this.onDragEnd());
    window.addEventListener('touchmove', (e) => this.onDragMove(e), { passive: false });
    window.addEventListener('touchend', () => this.onDragEnd());

    document.querySelectorAll('.btn-reset-draggables').forEach((btn) => {
      btn.addEventListener('click', () => this.resetAll());
    });
  }

  private onDragStart(e: MouseEvent | TouchEvent, el: HTMLElement): void {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'BUTTON' ||
        target.tagName === 'A' ||
        target.tagName === 'INPUT' ||
        target.classList.contains('traffic-bulb') ||
        target.classList.contains('traffic-svg-bulb'))
    ) {
      return;
    }

    if (e.cancelable) e.preventDefault();
    this.activeEl = el;
    this.isDragging = true;
    this.hasMoved = false;
    el.style.cursor = 'grabbing';
    this.zIndexCounter += 2;
    el.style.zIndex = String(this.zIndexCounter);

    const point = 'touches' in e ? e.touches[0] : e;
    this.startX = point.clientX;
    this.startY = point.clientY;
    this.origTranslateX = parseFloat(el.getAttribute('data-tx') || '0');
    this.origTranslateY = parseFloat(el.getAttribute('data-ty') || '0');
    this.baseTransform = el.getAttribute('data-base-transform') || '';

    sound.playCartridgeHover();
  }

  private onDragMove(e: MouseEvent | TouchEvent): void {
    if (!this.isDragging || !this.activeEl) return;

    const point = 'touches' in e ? e.touches[0] : e;
    const dx = point.clientX - this.startX;
    const dy = point.clientY - this.startY;

    if (!this.hasMoved && Math.hypot(dx, dy) > 5) {
      this.hasMoved = true;
    }

    const newTx = this.origTranslateX + dx;
    const newTy = this.origTranslateY + dy;

    this.activeEl.setAttribute('data-tx', String(newTx));
    this.activeEl.setAttribute('data-ty', String(newTy));
    this.activeEl.style.transform = this.baseTransform
      ? `translate(${newTx}px, ${newTy}px) ${this.baseTransform}`
      : `translate(${newTx}px, ${newTy}px)`;
  }

  private onDragEnd(): void {
    if (!this.isDragging || !this.activeEl) return;

    const finishedEl = this.activeEl;
    finishedEl.style.cursor = 'grab';
    if (this.hasMoved) {
      finishedEl.dataset.justDragged = 'true';
      setTimeout(() => {
        delete finishedEl.dataset.justDragged;
      }, 60);
      sound.playCassetteClick();
    }

    this.activeEl = null;
    this.isDragging = false;
    this.hasMoved = false;
  }

  resetAll(): void {
    sound.playCassetteClick();
    this.trackedElements.forEach((el) => {
      el.setAttribute('data-tx', '0');
      el.setAttribute('data-ty', '0');
      const base = el.getAttribute('data-base-transform') || '';
      el.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
      el.style.transform = base;
      setTimeout(() => {
        el.style.transition = '';
      }, 400);
    });
  }
}

export function buildTransformWithOffset(el: HTMLElement, extraTransform: string): string {
  const tx = parseFloat(el.getAttribute('data-tx') || '0');
  const ty = parseFloat(el.getAttribute('data-ty') || '0');
  return tx !== 0 || ty !== 0 ? `translate(${tx}px, ${ty}px) ${extraTransform}` : extraTransform;
}

export const draggableSystem = new DraggableSystem();
