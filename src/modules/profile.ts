import { fallbackProfileData } from '../data/fallback';
import { portfolioStore } from '../state/portfolioStore';
import type { SiteSettings, SocialLink, TrafficLightState } from '../types/portfolio';
import { escapeHtml, sanitizeUrl } from '../utils/html';
import { sound } from './audio';
import { buildTransformWithOffset } from './draggable';

export function getBrandSvgIcon(platformOrName: string | undefined): string {
  const p = (platformOrName || '').toLowerCase().trim();

  if (p.includes('vgen')) {
    return `<svg class="w-3.5 h-3.5 shrink-0 rounded-[3px]" viewBox="0 0 24 24" fill="none">
      <rect width="24" height="24" rx="5" fill="#B8FF26"/>
      <path d="M5.5 6L10.5 17.5H13.5L18.5 6H15.2L12 13.5L8.8 6H5.5Z" fill="#140b24"/>
    </svg>`;
  }

  if (p.includes('youtube') || p.includes('yt') || p.includes('video')) {
    return `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="#ff0000">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>`;
  }

  if (p.includes('twitter') || p === 'x' || p.includes('tweet')) {
    return `<svg class="w-3.5 h-3.5 shrink-0 fill-current text-zinc-900" viewBox="0 0 24 24">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>`;
  }

  if (p.includes('instagram') || p.includes('ig')) {
    return `<svg class="w-3.5 h-3.5 shrink-0 text-pink-600 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
    </svg>`;
  }

  if (p.includes('discord')) {
    return `<svg class="w-3.5 h-3.5 shrink-0 fill-[#5865F2]" viewBox="0 0 24 24">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
    </svg>`;
  }

  if (p.includes('mail') || p.includes('contact') || p.includes('gmail')) {
    return `<svg class="w-3.5 h-3.5 shrink-0 text-pink-600 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="3"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>`;
  }

  return `<svg class="w-3.5 h-3.5 shrink-0 text-amber-500" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l2.4 5.4 5.8.6-4.3 3.9 1.2 5.7L12 15l-5.1 2.6 1.2-5.7-4.3-3.9 5.8-.6L12 2z"/>
  </svg>`;
}

function renderSocialButtons(socials: SocialLink[]): string {
  return socials
    .map((soc) => {
      const label = escapeHtml(soc.name || soc.platform || 'Link');
      const href = escapeHtml(sanitizeUrl(soc.url || soc.link));
      const icon = getBrandSvgIcon(soc.name || soc.platform || soc.icon);
      return `
        <a href="${href}" target="_blank" rel="noopener noreferrer" class="tape-social-btn" title="${label}">
          ${icon}
          <span>${label}</span>
        </a>
      `;
    })
    .join('');
}

class ProfileSignpostSystem {
  init(): void {
    this.renderProfile();
    this.bindTrafficLight();
    this.bindStreetSignsInteractions();
    this.applyStatusVisuals(portfolioStore.getTrafficLightState());

    portfolioStore.subscribeSettings(() => {
      this.applySiteSettings(portfolioStore.getSiteSettings());
    });
    portfolioStore.subscribeStatus(() => {
      this.applyStatusVisuals(portfolioStore.getTrafficLightState());
    });
  }

  private bindBounce(selector: string, activeTransform: string, restTransform: string, delayMs: number, playPop = true): void {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return;
    el.addEventListener('click', () => {
      if (playPop) {
        sound.playCapsulePop();
      } else {
        sound.playCartridgeHover();
      }
      el.style.transition = `transform ${delayMs}ms cubic-bezier(0.18, 0.89, 0.32, 1.28)`;
      el.style.transform = buildTransformWithOffset(el, activeTransform);
      setTimeout(() => {
        el.style.transform = buildTransformWithOffset(el, restTransform);
      }, delayMs);
    });
  }

  private bindStreetSignsInteractions(): void {
    this.bindBounce('.ref4-drag-roundabout', 'scale(1.1) rotate(-8deg)', 'rotate(-4deg)', 250, true);
    this.bindBounce('.ref4-drag-archery', 'scale(1.22) rotate(16deg)', 'rotate(8deg)', 350, true);
    this.bindBounce('.ref4-drag-gamepad', 'scale(1.1) rotate(-18deg)', 'rotate(-12deg)', 250, false);
    this.bindBounce('.ref4-drag-catexe', 'scale(1.1) rotate(2deg)', 'rotate(-3deg)', 250, true);

    const greenlight = document.querySelector<HTMLElement>('.ref4-drag-greenlight');
    if (greenlight) {
      greenlight.setAttribute('title', 'Click to cycle Commission Status');
      greenlight.addEventListener('click', () => {
        sound.playCassetteClick();
        const colors: TrafficLightState[] = ['green', 'yellow', 'red'];
        const current = portfolioStore.getTrafficLightState();
        const nextIdx = (colors.indexOf(current) + 1) % colors.length;
        portfolioStore.setTrafficLightState(colors[nextIdx]);
      });
    }
  }

  private renderProfile(): void {
    const nameEl = document.getElementById('profile-name');
    const handleEl = document.getElementById('profile-handle');
    const bioEl = document.getElementById('profile-bio');
    const avatarImg = document.getElementById('profile-avatar-img') as HTMLImageElement | null;
    const socialsContainer = document.getElementById('profile-socials-container');

    if (nameEl) {
      nameEl.innerHTML = `<span>${escapeHtml(fallbackProfileData.name)}</span> <span class="sticker-pink-script text-xl sm:text-2xl">creative</span>`;
    }
    if (handleEl) handleEl.textContent = fallbackProfileData.handle;
    if (bioEl) bioEl.textContent = fallbackProfileData.bio;
    if (avatarImg && fallbackProfileData.avatar) avatarImg.src = fallbackProfileData.avatar;
    if (socialsContainer) {
      socialsContainer.innerHTML = renderSocialButtons(fallbackProfileData.socials);
    }
  }

  applySiteSettings(settings: SiteSettings | null): void {
    if (!settings) return;
    const nameEl = document.getElementById('profile-name');
    const handleEl = document.getElementById('profile-handle');
    const bioEl = document.getElementById('profile-bio');
    const avatarImg = document.getElementById('profile-avatar-img') as HTMLImageElement | null;
    const socialsContainer = document.getElementById('profile-socials-container');

    if (settings.about_name && nameEl) {
      nameEl.innerHTML = `<span>${escapeHtml(settings.about_name.toUpperCase())}</span> <span class="sticker-pink-script text-xl sm:text-2xl">creative</span>`;
    }
    if (settings.about_role && handleEl) {
      const slug = (settings.about_name || 'gusti').toLowerCase().replace(/\s+/g, '.');
      handleEl.textContent = `@${slug} • ${settings.about_role}`;
    }
    if (settings.about_text && bioEl) {
      bioEl.textContent = settings.about_text;
    }
    if (settings.about_photo_url && avatarImg) {
      avatarImg.src = sanitizeUrl(settings.about_photo_url);
    }
    if (Array.isArray(settings.socials) && settings.socials.length > 0 && socialsContainer) {
      socialsContainer.innerHTML = renderSocialButtons(settings.socials);
    }
  }

  private bindTrafficLight(): void {
    const lights = document.querySelectorAll<HTMLElement>('.ref4-lamp, .traffic-lamp, .traffic-bulb, .traffic-svg-bulb');
    lights.forEach((lamp) => {
      lamp.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const color = target.getAttribute('data-color') as TrafficLightState | null;
        if (color === 'green' || color === 'yellow' || color === 'red') {
          sound.playCassetteClick();
          portfolioStore.setTrafficLightState(color);
        }
      });
    });
  }

  private applyStatusVisuals(color: TrafficLightState): void {
    const statusBadgeText = document.getElementById('status-badge-text');
    if (statusBadgeText) {
      if (color === 'green') {
        statusBadgeText.className = 'text-emerald-600 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2';
        statusBadgeText.innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span> OPEN FOR WORK ♡';
      } else if (color === 'yellow') {
        statusBadgeText.className = 'text-amber-600 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2';
        statusBadgeText.innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span> WAITLIST ONLY ★';
      } else {
        statusBadgeText.className = 'text-rose-600 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2';
        statusBadgeText.innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span> SLOTS FULL (CLOSED) ✕';
      }
    }

    const lights = document.querySelectorAll<HTMLElement>('.ref4-lamp, .traffic-lamp, .traffic-bulb, .traffic-svg-bulb');
    lights.forEach((lamp) => {
      const lampColor = lamp.getAttribute('data-color');
      if (lampColor === color) {
        lamp.classList.add('bulb-active', 'lamp-active');
        if (lamp.tagName.toLowerCase() === 'circle') {
          lamp.setAttribute('opacity', '1');
          lamp.setAttribute('stroke-width', '7');
        }
      } else {
        lamp.classList.remove('bulb-active', 'lamp-active');
        if (lamp.tagName.toLowerCase() === 'circle') {
          lamp.setAttribute('opacity', '0.35');
          lamp.setAttribute('stroke-width', '5');
        }
      }
    });
  }
}

export const profileSignpost = new ProfileSignpostSystem();
