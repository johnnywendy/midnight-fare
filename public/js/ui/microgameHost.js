import { PALETTE } from '../art/palette.js';
import { STAGE_ART } from '../art/stageArt.js';
import { CAST_CANVAS, prewarmCastCache } from '../art/castCanvas.js';
import { StageFX } from '../art/fx.js';
import { soundEngine } from '../audio/soundEngine.js';

prewarmCastCache();

/**
 * Standardized runtime harness for Midnight Fare micro-games + animated Odd Taxi transit scenes.
 * Handles HiDPI resizing, normalized touch/mouse/keyboard inputs, touch ripples,
 * hitstop freeze-frames, timer fuse bar, and live results.
 */
export class MicrogameHost {
  constructor({ canvas, timerFillEl }) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.timerFillEl = timerFillEl;
    this.rafId = null;
    this.instance = null;
    this.active = false;
    this.transitActive = false;
    this.fx = new StageFX();
    this.width = 640;
    this.height = 420;
    this.dpr = 1;
    this.isPointerDown = false;
    this._boundCleanup = [];
  }

  startTransitScene(opts = {}) {
    this.unmount();
    this._resize();
    this.transitActive = true;
    const t0 = performance.now();

    const onResize = () => this._resize();
    window.addEventListener('resize', onResize);
    this._boundCleanup = [() => window.removeEventListener('resize', onResize)];

    const loop = (now) => {
      if (!this.transitActive) return;
      const t = (now - t0) / 1000;
      const g = this.g;
      g.save();
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      STAGE_ART.drawCabInteriorTransit(g, this.width, this.height, t, opts);
      g.restore();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  mount(gameModule, options) {
    this.unmount();

    const {
      seed = Math.floor(Math.random() * 1e9),
      difficulty = 1,
      mode = 'vs',
      durationMs = gameModule.durationMs,
      onComplete,
      onCoopProgress,
    } = options;

    this._resize();
    this.fx = new StageFX();
    this.active = true;

    let startedAt = performance.now();
    let lastAt = startedAt;
    let elapsed = 0;
    let completed = false;
    let timeoutFired = false;

    const host = this;
    const ctx = {
      canvas: this.canvas,
      get width() {
        return host.width;
      },
      get height() {
        return host.height;
      },
      get elapsed() {
        return elapsed;
      },
      durationMs,
      seed,
      difficulty,
      mode,
      coopStyle: gameModule.coopStyle,
      palette: PALETTE,
      art: STAGE_ART,
      cast: CAST_CANVAS,
      fx: this.fx,
      audio: soundEngine,
      timeRemainingRatio() {
        return Math.max(0, Math.min(1, 1 - (elapsed * 1000) / durationMs));
      },
      reportCoopProgress(delta) {
        onCoopProgress?.(delta);
      },
      complete(success, speedRatio = 0) {
        if (completed) return;
        completed = true;
        if (success) {
          host.fx.celebrate(host.width, host.height);
        } else {
          host.fx.flash(PALETTE.meterRed, 0.24);
          host.fx.edgeGlow(PALETTE.meterRed, 0.85);
        }
        onComplete?.({ success: Boolean(success), speedRatio });
      },
    };

    this.instance = gameModule.mount(ctx);

    const getCoords = (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * this.width,
        y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * this.height,
      };
    };

    const onDown = (ev) => {
      ev.preventDefault();
      soundEngine.unlock();
      this.isPointerDown = true;
      try {
        this.canvas.setPointerCapture?.(ev.pointerId);
      } catch {
        // Ignore capture failures
      }
      const { x, y } = getCoords(ev);
      this.fx.ripple(x, y, PALETTE.cabYellow);
      this.fx.addTrailPoint(x, y);
      this.instance?.onPointerDown?.(x, y);
    };

    const onMove = (ev) => {
      if (!this.isPointerDown && ev.pointerType === 'touch') return;
      const { x, y } = getCoords(ev);
      if (this.isPointerDown) this.fx.addTrailPoint(x, y);
      this.instance?.onPointerMove?.(x, y, this.isPointerDown);
    };

    const onUp = (ev) => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      const { x, y } = getCoords(ev);
      this.instance?.onPointerUp?.(x, y);
    };

    const onKeyDown = (ev) => {
      if (ev.repeat) return;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key)) {
        ev.preventDefault();
      }
      soundEngine.unlock();
      this.instance?.onKeyDown?.(ev.key);
    };

    const onKeyUp = (ev) => {
      this.instance?.onKeyUp?.(ev.key);
    };

    const onResize = () => this._resize();

    this.canvas.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    this._boundCleanup = [
      () => this.canvas.removeEventListener('pointerdown', onDown),
      () => window.removeEventListener('pointermove', onMove),
      () => window.removeEventListener('pointerup', onUp),
      () => window.removeEventListener('pointercancel', onUp),
      () => window.removeEventListener('keydown', onKeyDown),
      () => window.removeEventListener('keyup', onKeyUp),
      () => window.removeEventListener('resize', onResize),
    ];

    const loop = (now) => {
      if (!this.active) return;
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastAt) / 1000));
      lastAt = now;
      elapsed = (now - startedAt) / 1000;

      const remainingRatio = Math.max(0, 1 - (elapsed * 1000) / durationMs);
      if (this.timerFillEl) {
        this.timerFillEl.style.transform = `scaleX(${remainingRatio})`;
        this.timerFillEl.classList.toggle('urgent', remainingRatio < 0.28);
      }

      if (remainingRatio <= 0 && !timeoutFired) {
        timeoutFired = true;
        this.instance?.onTimeout?.();
      }

      const frozen = this.fx.consumeHitstop(rawDt);
      if (!frozen) {
        this.instance?.update?.(rawDt);
      }
      this.fx.update(rawDt);

      const g = this.g;
      g.save();
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.fx.applyShake(g);
      this.instance?.render?.(g);
      this.fx.render(g, this.width, this.height);
      g.restore();

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(280, Math.round(rect.width));
    this.height = Math.max(240, Math.round(rect.height));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  unmount() {
    this.active = false;
    this.transitActive = false;
    this.isPointerDown = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const fn of this._boundCleanup) fn();
    this._boundCleanup = [];
    if (this.instance) {
      this.instance.destroy?.();
      this.instance = null;
    }
  }
}
