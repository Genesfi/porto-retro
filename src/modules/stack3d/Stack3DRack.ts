import * as THREE from 'three';
import { portfolioStore } from '../../state/portfolioStore';
import type { WorkItem } from '../../types/portfolio';
import { sound } from '../audio';
import { cassetteDeck } from '../cassette';
import { modal } from '../modal';
import { RackTextureRegistry } from './textures';

interface CartridgeUserData {
  workIndex: number;
  work: WorkItem;
  globalIndex: number;
  lane: number;
  column: number;
  baseY: number;
  isFeatured: boolean;
  featuredType: number;
  accentColor: string;
  restingTexture: THREE.CanvasTexture;
  ribbedTopTexture: THREE.CanvasTexture;
  activeTopTexture: THREE.CanvasTexture;
  artTexture: THREE.CanvasTexture;
  frontMat: THREE.MeshBasicMaterial;
  topMat: THREE.MeshStandardMaterial;
  darkEdgeMat: THREE.MeshStandardMaterial;
  sideSpineMat: THREE.MeshStandardMaterial;
  neonEdgeMat: THREE.MeshStandardMaterial;
}

class SweetBoom3DRackSystem {
  private container: HTMLElement | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private rackGroup: THREE.Group | null = null;
  private cartridgeMeshes: THREE.Mesh[] = [];
  private hitProxyMeshes: THREE.Mesh[] = [];
  private raycaster: THREE.Raycaster | null = null;
  private mouse = new THREE.Vector2(-999, -999);
  private hoveredIndex = -1;
  private targetYPositions: number[] = [];
  private works: WorkItem[] = portfolioStore.getWorks();
  private activeCategory = 'ALL';
  private registry = new RackTextureRegistry();
  private sharedMaterials: THREE.Material[] = [];
  private sharedGeometries: THREE.BufferGeometry[] = [];
  private animId: number | null = null;
  private isVisible = true;

  init(): void {
    this.container = document.getElementById('sweetboom-three-canvas-box');
    if (!this.container) return;

    this.works = portfolioStore.getWorks();
    this.initThreeScene();
    this.observeVisibility();

    portfolioStore.subscribeWorks(() => {
      this.works = portfolioStore.getWorks();
      if (this.scene) {
        this.rebuildRack();
        this.initCornerWindowsPreview();
        this.initCategoryFilters();
      }
    });
  }

  private observeVisibility(): void {
    const section = document.getElementById('cartridge-section');
    if (section && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries[0]?.isIntersecting ?? true;
          if (this.isVisible && !document.hidden && this.animId === null) {
            this.startRenderLoop();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(section);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.isVisible && this.animId === null) {
        this.startRenderLoop();
      }
    });
  }

  private initThreeScene(): void {
    if (!this.container || this.renderer) return;

    const width = this.container.clientWidth || 980;
    const height = this.container.clientHeight || 580;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x12081e);
    this.scene.fog = new THREE.FogExp2(0x12081e, 0.012);

    const isMobile = width < 640;
    this.camera = new THREE.PerspectiveCamera(isMobile ? 35 : 30, width / height, 0.1, 100);
    if (isMobile) {
      this.camera.position.set(6.2, 7.8, 12.8);
    } else {
      this.camera.position.set(5.0, 6.2, 10.2);
    }
    this.camera.lookAt(0.2, 0.1, 0.0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
    dirLight.position.set(6, 12, 8);
    this.scene.add(dirLight);

    const greenRimLight = new THREE.PointLight(0x00f59b, 1.6, 25, 0);
    greenRimLight.position.set(-7, 6, 3);
    this.scene.add(greenRimLight);

    const cyanRimLight = new THREE.PointLight(0x00e5ff, 1.4, 25, 0);
    cyanRimLight.position.set(0, 7, 1);
    this.scene.add(cyanRimLight);

    const pinkRimLight = new THREE.PointLight(0xff2a85, 1.6, 25, 0);
    pinkRimLight.position.set(7, 7, -2);
    this.scene.add(pinkRimLight);

    this.rebuildRack();
    this.initCornerWindowsPreview();
    this.initCategoryFilters();

    this.raycaster = new THREE.Raycaster();
    this.bindMouseEvents();
    this.startRenderLoop();

    window.addEventListener('resize', () => {
      if (!this.container || !this.renderer || !this.camera) return;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (w === 0 || h === 0) return;
      const isMob = w < 640;
      this.camera.fov = isMob ? 35 : 30;
      if (isMob) {
        this.camera.position.set(6.2, 7.8, 12.8);
      } else {
        this.camera.position.set(5.0, 6.2, 10.2);
      }
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
  }

  private disposeRack(): void {
    if (this.rackGroup && this.scene) {
      this.scene.remove(this.rackGroup);
    }
    this.cartridgeMeshes.forEach((mesh) => {
      const data = mesh.userData as CartridgeUserData;
      data.frontMat?.dispose();
      data.topMat?.dispose();
    });
    this.hitProxyMeshes.forEach((proxy) => {
      (proxy.material as THREE.Material)?.dispose();
    });
    this.sharedMaterials.forEach((mat) => mat.dispose());
    this.sharedGeometries.forEach((geom) => geom.dispose());
    this.registry.disposeAll();

    this.sharedMaterials = [];
    this.sharedGeometries = [];
    this.cartridgeMeshes = [];
    this.hitProxyMeshes = [];
    this.targetYPositions = [];
    this.rackGroup = null;
  }

  private rebuildRack(): void {
    if (!this.scene || this.works.length === 0) return;
    this.disposeRack();

    this.rackGroup = new THREE.Group();

    const ribbedTopTexture = this.registry.getSharedRibbedTop();
    const ribbedSideTexture = this.registry.getSharedRibbedSide();

    const darkEdgeMat = new THREE.MeshStandardMaterial({ color: 0x141019, roughness: 0.6, metalness: 0.1 });
    const neonGreenEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x00f59b,
      roughness: 0.3,
      metalness: 0.2,
      emissive: new THREE.Color(0x00f59b),
      emissiveIntensity: 0.5,
    });
    const neonCyanEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      roughness: 0.3,
      metalness: 0.2,
      emissive: new THREE.Color(0x00e5ff),
      emissiveIntensity: 0.5,
    });
    const neonPinkEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xff2a85,
      roughness: 0.3,
      metalness: 0.2,
      emissive: new THREE.Color(0xff2a85),
      emissiveIntensity: 0.5,
    });
    const sideSpineMat = new THREE.MeshStandardMaterial({ map: ribbedSideTexture, roughness: 0.6, metalness: 0.15 });
    this.sharedMaterials.push(darkEdgeMat, neonGreenEdgeMat, neonCyanEdgeMat, neonPinkEdgeMat, sideSpineMat);

    const cartGeom = new THREE.BoxGeometry(2.75, 1.85, 0.22);
    const hitGeom = new THREE.BoxGeometry(2.85, 2.5, 0.28);
    this.sharedGeometries.push(cartGeom, hitGeom);

    const lanes = [
      { offsetX: -1.85, offsetY: -0.12, offsetZ: 0.15 },
      { offsetX: 1.85, offsetY: 0.12, offsetZ: -0.15 },
    ];

    const countPerRow = Math.max(14, Math.ceil(this.works.length / 2));
    let globalWorkIdx = 0;

    for (let r = 0; r < lanes.length; r++) {
      const lane = lanes[r];
      for (let c = 0; c < countPerRow; c++) {
        const t = c / (countPerRow - 1);
        const workIndex = globalWorkIdx % this.works.length;
        const work = this.works[workIndex];

        const xPos = lane.offsetX + (t - 0.5) * 4.9;
        const zPos = lane.offsetZ + (1 - t) * 3.4 - 1.7;
        const waveY =
          r === 0
            ? Math.sin(t * Math.PI * 2.2 - 0.5) * 0.4 + t * 0.75
            : -Math.sin(t * Math.PI * 2.2 - 0.5) * 0.38 + t * 0.75;
        const baseY = lane.offsetY + waveY - 0.35;

        const isFeatured =
          (r === 0 && c === 2) ||
          (r === 1 && c === 5) ||
          (r === 0 && c === Math.min(10, countPerRow - 3));

        let featuredType = 0;
        let featuredAccent = '#00f59b';
        let neonEdgeMat = neonGreenEdgeMat;

        if (r === 0 && c === 2) {
          featuredType = 1;
          featuredAccent = '#00f59b';
          neonEdgeMat = neonGreenEdgeMat;
        } else if (r === 1 && c === 5) {
          featuredType = 2;
          featuredAccent = '#00e5ff';
          neonEdgeMat = neonCyanEdgeMat;
        } else if (isFeatured) {
          featuredType = 3;
          featuredAccent = '#ff2a85';
          neonEdgeMat = neonPinkEdgeMat;
        }

        const restingTexture = this.registry.createRestingFrontTexture(work, globalWorkIdx);
        const activeTopTexture = this.registry.getActiveTopTexture(work, featuredAccent);
        const artTexture = this.registry.getCoverTexture(work, globalWorkIdx, featuredAccent);

        const topMat = new THREE.MeshStandardMaterial({
          map: isFeatured ? activeTopTexture : ribbedTopTexture,
          roughness: 0.45,
          metalness: 0.1,
          emissive: isFeatured ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
          emissiveIntensity: isFeatured ? 0.25 : 0.0,
        });

        const frontCoverMat = new THREE.MeshBasicMaterial({
          map: isFeatured ? artTexture : restingTexture,
        });

        const materials: THREE.Material[] = [
          isFeatured ? neonEdgeMat : sideSpineMat,
          darkEdgeMat,
          topMat,
          darkEdgeMat,
          frontCoverMat,
          darkEdgeMat,
        ];

        const cartMesh = new THREE.Mesh(cartGeom, materials);
        const currentY = isFeatured ? baseY + 1.6 : baseY;
        cartMesh.position.set(xPos, currentY, zPos);
        cartMesh.rotation.x = -0.1;

        const userData: CartridgeUserData = {
          workIndex,
          work,
          globalIndex: globalWorkIdx,
          lane: r,
          column: c,
          baseY,
          isFeatured,
          featuredType,
          accentColor: featuredAccent,
          restingTexture,
          ribbedTopTexture,
          activeTopTexture,
          artTexture,
          frontMat: frontCoverMat,
          topMat,
          darkEdgeMat,
          sideSpineMat,
          neonEdgeMat,
        };
        cartMesh.userData = userData;

        this.rackGroup.add(cartMesh);
        this.cartridgeMeshes.push(cartMesh);
        this.targetYPositions.push(currentY);

        const hitProxy = new THREE.Mesh(hitGeom, new THREE.MeshBasicMaterial({ visible: false }));
        hitProxy.position.set(xPos, baseY + 0.8, zPos);
        hitProxy.rotation.x = -0.1;
        hitProxy.userData = { slotIndex: globalWorkIdx };
        this.hitProxyMeshes.push(hitProxy);
        this.rackGroup.add(hitProxy);

        globalWorkIdx++;
      }
    }

    this.rackGroup.position.set(-0.25, -0.12, 0);
    this.scene.add(this.rackGroup);
    this.updateHoverState(-1);
  }

  private initCornerWindowsPreview(): void {
    this.updatePreviewWindowsForCategory(this.activeCategory);
  }

  private bindMouseEvents(): void {
    if (!this.container) return;

    const updateMouseCoords = (clientX: number, clientY: number) => {
      if (!this.container) return;
      const rect = this.container.getBoundingClientRect();
      this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    this.container.addEventListener('mousemove', (e) => {
      updateMouseCoords(e.clientX, e.clientY);
    });

    this.container.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches[0]) {
          updateMouseCoords(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: true }
    );

    this.container.addEventListener('mouseleave', () => {
      this.mouse.set(-999, -999);
      this.updateHoverState(-1);
    });

    this.container.addEventListener('click', (e) => {
      updateMouseCoords(e.clientX, e.clientY);
      let targetIndex = this.hoveredIndex;
      if (targetIndex < 0 && this.raycaster && this.camera && this.hitProxyMeshes.length > 0) {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const hits = this.raycaster.intersectObjects(this.hitProxyMeshes);
        if (hits.length > 0) {
          targetIndex = hits[0].object.userData.slotIndex as number;
        }
      }

      if (targetIndex >= 0 && targetIndex < this.cartridgeMeshes.length) {
        sound.playCassetteClick();
        const data = this.cartridgeMeshes[targetIndex].userData as CartridgeUserData;
        if (data.work) {
          portfolioStore.openInCassette(data.work);
        }
      }
    });

    const tooltip = document.getElementById('sweetboom-hover-tooltip');
    if (tooltip) {
      tooltip.onclick = () => {
        sound.playCassetteClick();
        const activeIdx = parseInt(tooltip.dataset.activeWorkIndex || '', 10);
        const targetMesh =
          !Number.isNaN(activeIdx) && this.cartridgeMeshes[activeIdx]
            ? this.cartridgeMeshes[activeIdx]
            : null;
        const work = targetMesh
          ? (targetMesh.userData as CartridgeUserData).work
          : this.works[0] || null;
        if (work) {
          portfolioStore.openInCassette(work);
        }
      };
    }
  }

  private initCategoryFilters(): void {
    const container = document.getElementById('rack-filter-container');
    if (!container) return;

    const uniqueCategories: string[] = [];
    this.works
      .map((w) => (w.category || '').trim())
      .filter(Boolean)
      .forEach((cat) => {
        if (!uniqueCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
          uniqueCategories.push(cat);
        }
      });

    if (uniqueCategories.length === 0) {
      uniqueCategories.push('Simple MV', 'Semi Complex', 'Complex');
    }

    const allOptions = ['ALL', ...uniqueCategories];
    container.innerHTML = '';

    allOptions.forEach((opt) => {
      const btn = document.createElement('button');
      const isActive = (this.activeCategory || 'ALL').toUpperCase() === opt.toUpperCase();

      btn.className = `rack-category-pill flex items-center gap-1.5 px-4 py-1.5 rounded-full font-pixel text-[11px] tracking-wide transition-all cursor-pointer ${
        isActive
          ? 'bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 text-white border-2 border-white shadow-[3px_3px_0_#322435] scale-105 active'
          : 'bg-black/75 hover:bg-purple-900/60 text-purple-200 hover:text-white border border-purple-500/40 hover:border-pink-400 shadow-[2px_2px_0_rgba(0,0,0,0.5)]'
      }`;

      btn.textContent = `${opt === 'ALL' ? '★ ' : '💿 '}${opt.toUpperCase()}`;
      btn.onclick = (e) => {
        e.stopPropagation();
        this.filterByCategory(opt);
      };
      container.appendChild(btn);
    });
  }

  filterByCategory(category: string): void {
    sound.playCassetteClick();
    this.activeCategory = category;
    this.initCategoryFilters();

    if (this.cartridgeMeshes.length === 0) return;

    const countPerRow = Math.floor(this.cartridgeMeshes.length / 2);
    let selectedIndices: number[] = [];

    if (category === 'ALL') {
      const p1 = Math.min(2, countPerRow - 1);
      const p2 = countPerRow + Math.min(5, countPerRow - 1);
      const p3 = Math.min(10, countPerRow - 1);
      selectedIndices = [p1, p2, p3];
    } else {
      const catLower = category.toLowerCase().trim();
      const matchingIndices: number[] = [];

      for (let i = 0; i < this.cartridgeMeshes.length; i++) {
        const work = (this.cartridgeMeshes[i].userData as CartridgeUserData).work;
        if (work?.category && work.category.toLowerCase().includes(catLower)) {
          matchingIndices.push(i);
        }
      }

      if (matchingIndices.length > 0) {
        if (matchingIndices.length <= 4) {
          selectedIndices = matchingIndices;
        } else {
          const step = (matchingIndices.length - 1) / 3;
          selectedIndices = [
            matchingIndices[0],
            matchingIndices[Math.round(step)],
            matchingIndices[Math.round(step * 2)],
            matchingIndices[matchingIndices.length - 1],
          ];
        }
      } else {
        selectedIndices = [2, countPerRow + 5, 10];
      }
    }

    const featuredStyles = [
      { accent: '#00f59b', type: 1 },
      { accent: '#00e5ff', type: 2 },
      { accent: '#ff2a85', type: 3 },
      { accent: '#facc15', type: 1 },
    ];

    for (let i = 0; i < this.cartridgeMeshes.length; i++) {
      const mesh = this.cartridgeMeshes[i];
      const data = mesh.userData as CartridgeUserData;
      const sIdx = selectedIndices.indexOf(i);

      if (sIdx !== -1) {
        const style = featuredStyles[sIdx % featuredStyles.length];
        data.isFeatured = true;
        data.featuredType = style.type;
        data.accentColor = style.accent;
        data.activeTopTexture = this.registry.getActiveTopTexture(data.work, data.accentColor);
        data.artTexture = this.registry.getCoverTexture(data.work, data.globalIndex, data.accentColor);
        data.frontMat.map = data.artTexture;
        data.topMat.map = data.activeTopTexture;
        (mesh.material as THREE.Material[])[0] = data.neonEdgeMat;
        data.frontMat.needsUpdate = true;
        data.topMat.needsUpdate = true;
        this.targetYPositions[i] = data.baseY + 1.6;
      } else {
        data.isFeatured = false;
        data.frontMat.map = data.restingTexture;
        data.topMat.map = data.ribbedTopTexture;
        (mesh.material as THREE.Material[])[0] = data.sideSpineMat || data.darkEdgeMat;
        data.frontMat.needsUpdate = true;
        data.topMat.needsUpdate = true;
        this.targetYPositions[i] = data.baseY;
      }
    }

    this.updatePreviewWindowsForCategory(category);
  }

  private updatePreviewWindowsForCategory(category: string): void {
    const windows = document.querySelectorAll<HTMLElement>('.sweetboom-preview-window');
    if (windows.length === 0 || this.works.length === 0) return;

    let pool = this.works;
    if (category && category !== 'ALL') {
      const filtered = this.works.filter(
        (w) => w.category && w.category.toLowerCase().includes(category.toLowerCase())
      );
      if (filtered.length > 0) pool = filtered;
    }

    windows.forEach((win, idx) => {
      const work = pool[idx % pool.length];
      if (!work) return;

      const headerSpan = win.querySelector('.preview-win-header span:first-child');
      if (headerSpan && work.title) {
        headerSpan.textContent = work.title.slice(0, 14);
      }

      const img = win.querySelector('.preview-win-img') as HTMLImageElement | null;
      if (img) {
        const ytId = work.youtubeId;
        const thumbUrl = work.thumbnailUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '');
        if (thumbUrl) {
          img.src = thumbUrl;
          img.onerror = () => {
            if (ytId) img.src = `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`;
          };
        }
      }

      win.onclick = (e) => {
        e.stopPropagation();
        sound.playCassetteClick();
        portfolioStore.openInCassette(work);
      };
    });
  }

  private updateHoverState(newIndex: number): void {
    if (this.hoveredIndex === newIndex) return;
    this.hoveredIndex = newIndex;

    const tooltip = document.getElementById('sweetboom-hover-tooltip');
    const tooltipTitle = document.getElementById('tooltip-title');
    const tooltipCatBadge = document.getElementById('tooltip-category-badge');
    const tooltipTrackCode = document.getElementById('tooltip-track-code');
    const tooltipMetaInfo = document.getElementById('tooltip-meta-info');

    if (newIndex >= 0 && this.cartridgeMeshes[newIndex]) {
      sound.playCartridgeHover();
      const work = (this.cartridgeMeshes[newIndex].userData as CartridgeUserData).work;
      if (tooltip && work) {
        if (tooltipTitle) tooltipTitle.textContent = work.title || 'Portfolio MV';
        if (tooltipCatBadge) tooltipCatBadge.textContent = `★ ${(work.category || 'MV').toUpperCase()}`;
        if (tooltipTrackCode) tooltipTrackCode.textContent = `CH.${String(newIndex + 1).padStart(3, '0')}`;
        if (tooltipMetaInfo) {
          tooltipMetaInfo.textContent = `${(work.category || 'MV').toUpperCase()} • ${work.year || new Date().getFullYear()}`;
        }
        tooltip.style.opacity = '1';
        tooltip.style.transform = 'scale(1.02)';
        tooltip.dataset.activeWorkIndex = String(newIndex);
      }
    } else {
      const featuredMesh =
        this.cartridgeMeshes.find((m) => (m.userData as CartridgeUserData).isFeatured) ||
        this.cartridgeMeshes[0];
      const featuredWork = featuredMesh
        ? (featuredMesh.userData as CartridgeUserData).work
        : this.works[0] || null;
      if (tooltip && featuredWork) {
        if (tooltipTitle) tooltipTitle.textContent = featuredWork.title || 'Portfolio MV';
        if (tooltipCatBadge) {
          tooltipCatBadge.textContent = `★ ${(featuredWork.category || 'MV').toUpperCase()}`;
        }
        if (tooltipTrackCode) tooltipTrackCode.textContent = `CH.${featuredWork.spineCode || '001'}`;
        if (tooltipMetaInfo) {
          tooltipMetaInfo.textContent = `${(featuredWork.category || 'MV').toUpperCase()} • ${featuredWork.year || new Date().getFullYear()}`;
        }
        tooltip.style.opacity = '1';
        tooltip.style.transform = 'scale(1)';
        tooltip.dataset.activeWorkIndex = '0';
      }
    }

    for (let i = 0; i < this.cartridgeMeshes.length; i++) {
      const mesh = this.cartridgeMeshes[i];
      const data = mesh.userData as CartridgeUserData;

      const isActive = newIndex >= 0 ? i === newIndex : data.isFeatured;
      if (isActive) {
        this.targetYPositions[i] = data.baseY + 1.6;
        data.frontMat.map = data.artTexture;
        (mesh.material as THREE.Material[])[0] = data.neonEdgeMat;
        data.topMat.map = data.activeTopTexture;
      } else {
        this.targetYPositions[i] = data.baseY;
        data.frontMat.map = data.restingTexture;
        (mesh.material as THREE.Material[])[0] = data.sideSpineMat || data.darkEdgeMat;
        data.topMat.map = data.ribbedTopTexture;
      }
      data.frontMat.needsUpdate = true;
      data.topMat.needsUpdate = true;
    }
  }

  private startRenderLoop(): void {
    if (this.animId !== null) return;
    const tick = () => {
      if (!this.isVisible || document.hidden) {
        this.animId = null;
        return;
      }

      if (!cassetteDeck.isOpen() && !modal.isOpen()) {
        if (this.raycaster && this.camera && this.hitProxyMeshes.length > 0) {
          this.raycaster.setFromCamera(this.mouse, this.camera);
          const intersects = this.raycaster.intersectObjects(this.hitProxyMeshes);
          if (intersects.length > 0) {
            const hitIndex = intersects[0].object.userData.slotIndex as number;
            this.updateHoverState(hitIndex);
          } else {
            this.updateHoverState(-1);
          }
        }

        for (let i = 0; i < this.cartridgeMeshes.length; i++) {
          const mesh = this.cartridgeMeshes[i];
          const targetY = this.targetYPositions[i];
          if (typeof targetY === 'number' && !Number.isNaN(targetY)) {
            mesh.position.y += (targetY - mesh.position.y) * 0.16;
          }
        }

        if (this.renderer && this.scene && this.camera) {
          this.renderer.render(this.scene, this.camera);
        }
      }

      this.animId = requestAnimationFrame(tick);
    };

    this.animId = requestAnimationFrame(tick);
  }
}

export const sweetBoom3DRack = new SweetBoom3DRackSystem();
