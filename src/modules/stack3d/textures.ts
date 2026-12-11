import * as THREE from 'three';
import type { WorkItem } from '../../types/portfolio';

export class RackTextureRegistry {
  private textures = new Set<THREE.Texture>();
  private sharedRibbedTop: THREE.CanvasTexture | null = null;
  private sharedRibbedSide: THREE.CanvasTexture | null = null;
  private activeTopCache = new Map<string, THREE.CanvasTexture>();
  private coverCache = new Map<string, THREE.CanvasTexture>();

  private track<T extends THREE.Texture>(tex: T): T {
    this.textures.add(tex);
    return tex;
  }

  getSharedRibbedTop(): THREE.CanvasTexture {
    if (this.sharedRibbedTop) return this.sharedRibbedTop;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#14111a';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#3a3348';
    ctx.fillRect(0, 0, 512, 4);
    ctx.fillStyle = '#262032';
    ctx.fillRect(0, 4, 512, 4);
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(16, 12, 480, 44);

    for (let x = 20; x < 490; x += 12) {
      ctx.fillStyle = '#050408';
      ctx.fillRect(x, 14, 4, 40);
      ctx.fillStyle = '#1c1726';
      ctx.fillRect(x + 4, 14, 6, 40);
      ctx.fillStyle = '#483e5c';
      ctx.fillRect(x + 4, 14, 2, 40);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.sharedRibbedTop = this.track(tex);
    return tex;
  }

  getSharedRibbedSide(): THREE.CanvasTexture {
    if (this.sharedRibbedSide) return this.sharedRibbedSide;

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#14111a';
    ctx.fillRect(0, 0, 64, 512);

    for (let y = 14; y < 498; y += 14) {
      ctx.fillStyle = '#06050a';
      ctx.fillRect(6, y, 52, 5);
      ctx.fillStyle = '#1e1828';
      ctx.fillRect(6, y + 5, 52, 7);
      ctx.fillStyle = '#3c324e';
      ctx.fillRect(6, y + 5, 52, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.sharedRibbedSide = this.track(tex);
    return tex;
  }

  getActiveTopTexture(work: WorkItem, accentColor: string): THREE.CanvasTexture {
    const key = `${work.id}::${accentColor}`;
    const cached = this.activeTopCache.get(key);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#e8ecf4';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 5);
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 59, 512, 5);

    for (let x = 12; x < 120; x += 10) {
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(x, 12, 3, 40);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 3, 12, 5, 40);
    }
    for (let x = 392; x < 500; x += 10) {
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(x, 12, 3, 40);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 3, 12, 5, 40);
    }

    const label = (work.title || work.category || 'MUSIC VIDEO').slice(0, 18).toUpperCase();
    ctx.fillStyle = accentColor || '#00f59b';
    ctx.fillRect(130, 8, 252, 48);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.strokeRect(130, 8, 252, 48);

    ctx.font = '900 20px monospace';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.fillText(`★ ${label}`, 256, 40);
    ctx.textAlign = 'left';

    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.activeTopCache.set(key, this.track(tex));
    return tex;
  }

  createRestingFrontTexture(work: WorkItem, index: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 680;
    const ctx = canvas.getContext('2d')!;

    const title = work.title || `PORTFOLIO #${index + 1}`;
    const artist = work.artist || 'GUSTI N.';

    ctx.fillStyle = '#14111a';
    ctx.fillRect(0, 0, 1024, 680);

    for (let y = 30; y < 650; y += 28) {
      ctx.fillStyle = '#0a080f';
      ctx.fillRect(24, y, 976, 14);
      ctx.fillStyle = '#221c2a';
      ctx.fillRect(24, y + 14, 976, 3);
    }

    ctx.fillStyle = '#1b1624';
    ctx.fillRect(40, 120, 944, 440);
    ctx.strokeStyle = '#2b2339';
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 120, 944, 440);

    ctx.fillStyle = '#241c30';
    ctx.fillRect(60, 140, 904, 180);
    ctx.fillStyle = '#3a2e4c';
    ctx.fillRect(60, 140, 904, 30);

    ctx.font = 'bold 28px monospace';
    ctx.fillStyle = '#a78bfa';
    ctx.fillText(`[ ${artist} ] ${title.slice(0, 32)}`, 80, 210);

    ctx.font = '20px monospace';
    ctx.fillStyle = '#6d5a88';
    ctx.fillText(`RETRO MOTION VAULT // CH.${String(index + 1).padStart(3, '0')}`, 80, 260);

    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.track(tex);
  }

  getCoverTexture(work: WorkItem, index: number, accentColor: string): THREE.CanvasTexture {
    const key = `${work.id}::${index}::${accentColor}`;
    const cached = this.coverCache.get(key);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 680;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const color = accentColor || work.accentColor || '#00f59b';
    const title = work.title || 'RETRO MOTION';
    const artist = work.artist || 'GUSTI N.';
    const trackCode = `CH.${String(index + 1).padStart(3, '0')}`;

    ctx.fillStyle = '#0e0916';
    ctx.fillRect(0, 0, 1024, 680);

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 230, 680);

    ctx.fillStyle = '#000000';
    ctx.fillRect(226, 0, 4, 680);

    ctx.save();
    ctx.translate(36, 640);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '900 28px monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText('OFFICIAL MV ★ GUSTI N. ♥', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#000000';
    for (let bx = 70; bx < 205; bx += 7) {
      const barW = bx % 14 === 0 ? 4 : 2;
      ctx.fillRect(bx, 50, barW, 90);
    }

    ctx.font = '900 22px monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(trackCode, 70, 180);

    const spineLabel = (work.category || 'MUSIC VIDEO').toUpperCase().slice(0, 14);
    ctx.font = '900 20px sans-serif';
    ctx.fillText(spineLabel, 70, 220);

    ctx.font = 'bold 13px monospace';
    ctx.fillText('OFFICIAL MV', 70, 250);
    ctx.fillText(`PORTFOLIO ${work.year || new Date().getFullYear()}`, 70, 270);

    const destX = 230;
    const destY = 0;
    const destW = 794;
    const destH = 680;

    ctx.fillStyle = '#140e20';
    ctx.fillRect(destX, destY, destW, destH);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px "Space Grotesk", sans-serif';
    ctx.fillText(title.slice(0, 26), destX + 40, 310);

    ctx.fillStyle = color;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`${artist} ★ [1080p HD MV]`, destX + 40, 360);

    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;

    const ytId = work.youtubeId;
    const thumbUrl = work.thumbnailUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '');

    if (thumbUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.save();
        const imgRatio = img.width / img.height;
        const targetRatio = destW / destH;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;

        if (imgRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }

        ctx.drawImage(img, sx, sy, sw, sh, destX, destY, destW, destH);

        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.strokeRect(destX + 2, destY + 2, destW - 4, destH - 4);

        ctx.fillStyle = color;
        ctx.fillRect(destX + 4, 4, 18, 4);
        ctx.fillRect(destX + 4, 4, 4, 18);
        ctx.fillRect(1024 - 22, 4, 18, 4);
        ctx.fillRect(1024 - 8, 4, 4, 18);

        const grad = ctx.createLinearGradient(0, destH - 85, 0, destH);
        grad.addColorStop(0, 'rgba(10, 6, 18, 0.0)');
        grad.addColorStop(0.35, 'rgba(10, 6, 18, 0.72)');
        grad.addColorStop(1, 'rgba(10, 6, 18, 0.95)');
        ctx.fillStyle = grad;
        ctx.fillRect(destX, destH - 85, destW, 85);

        ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        ctx.shadowBlur = 6;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 26px "Space Grotesk", sans-serif';
        ctx.fillText(title.slice(0, 32), destX + 20, destH - 38);

        ctx.font = 'bold 16px monospace';
        ctx.fillStyle = color;
        ctx.fillText(`★ ${artist} • ${work.category || 'MV'}`, destX + 20, destH - 14);

        ctx.shadowBlur = 0;
        ctx.restore();
        tex.needsUpdate = true;
      };

      img.onerror = () => {
        if (ytId && !img.src.includes('mqdefault')) {
          img.src = `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`;
        }
      };

      img.src = thumbUrl;
    }

    this.coverCache.set(key, this.track(tex));
    return tex;
  }

  disposeAll(): void {
    this.textures.forEach((tex) => tex.dispose());
    this.textures.clear();
    this.sharedRibbedTop = null;
    this.sharedRibbedSide = null;
    this.activeTopCache.clear();
    this.coverCache.clear();
  }
}
