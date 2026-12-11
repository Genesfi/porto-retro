import { portfolioStore } from '../state/portfolioStore';
import type { WorkItem } from '../types/portfolio';
import { sound } from './audio';
import { cassetteDeck } from './cassette';

interface CapsuleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  color: {
    top: string;
    bot: string;
    stroke: string;
    shadow: string;
  };
}

class GachaponSystem {
  private isSpinning = false;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private capsules: CapsuleParticle[] = [];
  private animId: number | null = null;
  private isVisible = true;
  private works: WorkItem[] = portfolioStore.getWorks();

  init(): void {
    this.works = portfolioStore.getWorks();
    this.updateWorksCountBadge();
    this.initCanvasPhysics();
    this.bindEvents();
    this.observeVisibility();

    portfolioStore.subscribeWorks(() => {
      this.works = portfolioStore.getWorks();
      this.updateWorksCountBadge();
    });
  }

  private updateWorksCountBadge(): void {
    const countEl = document.getElementById('gacha-works-count');
    if (countEl) {
      countEl.textContent = String(this.works.length);
    }
  }

  private observeVisibility(): void {
    const section = document.getElementById('gacha-section');
    if (section && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries[0]?.isIntersecting ?? true;
          if (this.isVisible && !document.hidden && this.animId === null) {
            this.startPhysicsLoop();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(section);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.isVisible && this.animId === null) {
        this.startPhysicsLoop();
      }
    });
  }

  private initCanvasPhysics(): void {
    this.canvas = document.getElementById('gacha-physics-canvas') as HTMLCanvasElement | null;
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) return;

    const w = (this.canvas.width = 340);
    const h = (this.canvas.height = 240);

    const palettes = [
      { top: '#fff0f5', bot: '#ff69b4', stroke: '#e11d48', shadow: '#fb7185' },
      { top: '#f0fdf4', bot: '#34d399', stroke: '#059669', shadow: '#6ee7b7' },
      { top: '#fefce8', bot: '#facc15', stroke: '#ca8a04', shadow: '#fde047' },
      { top: '#faf5ff', bot: '#c084fc', stroke: '#7c3aed', shadow: '#d8b4fe' },
      { top: '#f0f9ff', bot: '#38bdf8', stroke: '#0284c7', shadow: '#7dd3fc' },
      { top: '#fff1f2', bot: '#fb7185', stroke: '#e11d48', shadow: '#fda4af' },
    ];

    this.capsules = [];
    for (let i = 0; i < 18; i++) {
      const p = palettes[i % palettes.length];
      this.capsules.push({
        x: 40 + Math.random() * (w - 80),
        y: 60 + Math.random() * (h - 100),
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        r: 17 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.05,
        color: p,
      });
    }

    this.startPhysicsLoop();
  }

  private startPhysicsLoop(): void {
    if (this.animId !== null) return;
    const loop = () => {
      if (!this.isVisible || document.hidden) {
        this.animId = null;
        return;
      }
      if (!cassetteDeck.isOpen()) {
        this.updatePhysics();
        this.drawCanvas();
      }
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  private updatePhysics(): void {
    if (!this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const minX = 25;
    const maxX = w - 25;
    const minY = 20;
    const maxY = h - 20;

    this.capsules.forEach((c) => {
      c.x += c.vx;
      c.y += c.vy;
      c.rot += c.vrot;

      if (c.x - c.r < minX) {
        c.x = minX + c.r;
        c.vx *= -0.85;
      }
      if (c.x + c.r > maxX) {
        c.x = maxX - c.r;
        c.vx *= -0.85;
      }
      if (c.y - c.r < minY) {
        c.y = minY + c.r;
        c.vy *= -0.85;
      }
      if (c.y + c.r > maxY) {
        c.y = maxY - c.r;
        c.vy *= -0.85;
      }

      c.vx *= 0.99;
      c.vy *= 0.99;
      c.vx += (Math.random() - 0.5) * 0.12;
      c.vy += (Math.random() - 0.5) * 0.12;
    });
  }

  private drawCanvas(): void {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.capsules.forEach((c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);

      ctx.shadowColor = 'rgba(236, 72, 153, 0.25)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;

      ctx.beginPath();
      ctx.arc(0, 0, c.r, Math.PI, 0, false);
      const gradTop = ctx.createRadialGradient(-c.r * 0.35, -c.r * 0.35, c.r * 0.05, 0, 0, c.r);
      gradTop.addColorStop(0, '#ffffff');
      gradTop.addColorStop(0.5, c.color.top);
      gradTop.addColorStop(1, c.color.shadow);
      ctx.fillStyle = gradTop;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.color.stroke;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, c.r, 0, Math.PI, false);
      const gradBot = ctx.createRadialGradient(-c.r * 0.2, c.r * 0.2, c.r * 0.1, 0, 0, c.r);
      gradBot.addColorStop(0, '#ffffff');
      gradBot.addColorStop(0.3, c.color.shadow);
      gradBot.addColorStop(1, c.color.bot);
      ctx.fillStyle = gradBot;
      ctx.fill();
      ctx.strokeStyle = c.color.stroke;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-c.r, 0);
      ctx.lineTo(c.r, 0);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.color.stroke;
      ctx.stroke();

      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = 3;
      ctx.fillText('♥', 0, c.r * 0.45);
      ctx.shadowBlur = 0;

      ctx.beginPath();
      ctx.arc(-c.r * 0.35, -c.r * 0.35, c.r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fill();

      ctx.restore();
    });
  }

  private agitateCapsules(): void {
    this.capsules.forEach((c) => {
      c.vx = (Math.random() - 0.5) * 16;
      c.vy = -Math.random() * 14;
      c.vrot = (Math.random() - 0.5) * 0.4;
    });
  }

  private bindEvents(): void {
    document.getElementById('gacha-crank-interactive')?.addEventListener('click', () => this.spin());
    document.getElementById('gacha-spin-btn')?.addEventListener('click', () => this.spin());

    if (this.canvas) {
      let isHolding = false;
      let shakeInterval: number | null = null;

      const startHoldShake = () => {
        isHolding = true;
        sound.playGachaCrankClick();
        document.querySelector('.gachapon-machine-cabinet-3d')?.classList.add('gacha-shaking-active');
        this.agitateCapsules();
        shakeInterval = window.setInterval(() => {
          if (!isHolding) return;
          this.capsules.forEach((c) => {
            c.vx += (Math.random() - 0.5) * 20;
            c.vy += (Math.random() - 0.7) * 18;
            c.vrot += (Math.random() - 0.5) * 0.45;
          });
        }, 70);
      };

      const stopHoldShake = () => {
        if (!isHolding) return;
        isHolding = false;
        if (shakeInterval !== null) {
          clearInterval(shakeInterval);
          shakeInterval = null;
        }
        document.querySelector('.gachapon-machine-cabinet-3d')?.classList.remove('gacha-shaking-active');
      };

      this.canvas.addEventListener('mousedown', startHoldShake);
      window.addEventListener('mouseup', stopHoldShake);
      this.canvas.addEventListener('touchstart', startHoldShake, { passive: true });
      window.addEventListener('touchend', stopHoldShake);
    }
  }

  spin(): void {
    if (this.isSpinning || this.works.length === 0) return;
    this.isSpinning = true;
    sound.playCoinInsert();

    const crank = document.getElementById('gacha-crank-interactive');
    const chuteDoor = document.getElementById('gacha-drop-hatch');

    if (crank) {
      crank.classList.add('crank-rotating');
      let ticks = 0;
      const tickInterval = window.setInterval(() => {
        sound.playGachaCrankClick();
        ticks++;
        if (ticks > 5) clearInterval(tickInterval);
      }, 120);
    }

    this.agitateCapsules();

    setTimeout(() => {
      sound.playCapsuleDrop();
      chuteDoor?.classList.add('hatch-open');
      crank?.classList.remove('crank-rotating');

      setTimeout(() => {
        this.revealPrize();
        chuteDoor?.classList.remove('hatch-open');
        this.isSpinning = false;
      }, 600);
    }, 850);
  }

  private revealPrize(): void {
    if (this.works.length === 0) return;
    sound.playCapsulePop();
    const randomIndex = Math.floor(Math.random() * this.works.length);
    const prizeWork = this.works[randomIndex];

    portfolioStore.openInCassette(prizeWork, true);
    setTimeout(() => {
      if (!cassetteDeck.getIsPlaying()) {
        cassetteDeck.togglePlay();
      }
    }, 450);
  }
}

export const gachaponSystem = new GachaponSystem();
