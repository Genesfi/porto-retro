import { fallbackProfileData } from '../data/fallback';
import { portfolioStore } from '../state/portfolioStore';
import type { CommissionItem, SocialLink } from '../types/portfolio';
import { escapeHtml, sanitizeUrl } from '../utils/html';
import { sound } from './audio';
import { getBrandSvgIcon } from './profile';

function renderCommissionRows(commissions: CommissionItem[]): string {
  if (commissions.length === 0) {
    return `
      <div class="bg-emerald-950/20 border border-dashed border-emerald-500/40 rounded-xl p-3 flex items-center justify-between text-xs">
        <div class="flex items-center gap-2">
          <span class="font-mono text-emerald-400 text-[10px]">#01</span>
          <span class="font-bold text-emerald-200 text-[11px] sm:text-xs">Queue Clear • Ready for New Commissions</span>
        </div>
        <span class="bg-emerald-500/20 text-emerald-300 font-mono text-[9px] px-2 py-0.5 rounded border border-emerald-400/50 font-bold">
          AVAILABLE
        </span>
      </div>
    `;
  }

  return commissions
    .slice(0, 6)
    .map((item, idx) => {
      const title = escapeHtml(item.title || item.project_name || item.client_name || `Commission #${idx + 1}`);
      const rawStatus = (item.status || 'IN QUEUE').toUpperCase();
      const progressText = typeof item.progress === 'number' ? ` ${item.progress}%` : '';

      const isAvailable = rawStatus.includes('OPEN') || rawStatus.includes('AVAILABLE');
      const isActive = rawStatus.includes('PROGRESS') || rawStatus.includes('PRODUCTION');

      const rowClass = isAvailable
        ? 'bg-emerald-950/20 border-dashed border-emerald-500/40'
        : 'bg-purple-950/40 border-purple-500/30';
      const badgeClass = isAvailable
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
        : isActive
          ? 'bg-yellow-500/20 text-yellow-300 border-yellow-400/40'
          : 'bg-blue-500/20 text-blue-300 border-blue-400/40';

      return `
        <div class="${rowClass} border rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span class="font-mono text-zinc-400 text-[10px] shrink-0">#${String(idx + 1).padStart(2, '0')}</span>
            <span class="font-bold text-white text-[11px] sm:text-xs truncate">${title}</span>
          </div>
          <span class="${badgeClass} font-mono text-[9px] px-2 py-0.5 rounded border font-bold shrink-0">
            ${escapeHtml(rawStatus)}${escapeHtml(progressText)}
          </span>
        </div>
      `;
    })
    .join('');
}

function renderContactSocials(socials: SocialLink[]): string {
  return socials
    .map((soc) => {
      const name = escapeHtml(soc.name || soc.platform || 'Link');
      const url = escapeHtml(sanitizeUrl(soc.url || soc.link));
      const icon = getBrandSvgIcon(soc.name || soc.platform || soc.icon);
      return `
        <a href="${url}" target="_blank" rel="noopener noreferrer" class="flex items-center gap-2 p-2.5 bg-purple-950/50 hover:bg-pink-900/40 border border-purple-500/30 hover:border-pink-400/60 rounded-xl transition text-xs font-bold text-zinc-100 hover:text-white">
          ${icon}
          <span class="truncate">${name}</span>
        </a>
      `;
    })
    .join('');
}

export class NavModalsController {
  private waitlistModal: HTMLElement | null = null;
  private contactModal: HTMLElement | null = null;
  private currentEmail = fallbackProfileData.email;

  init(): void {
    this.waitlistModal = document.getElementById('nav-waitlist-modal');
    this.contactModal = document.getElementById('nav-contact-modal');

    const waitlistBtn = document.getElementById('nav-waitlist-btn');
    const contactBtn = document.getElementById('nav-contact-btn');
    const waitlistClose = document.getElementById('waitlist-close-btn');
    const contactClose = document.getElementById('contact-close-btn');
    const waitlistToContact = document.getElementById('waitlist-to-contact-btn');
    const copyEmailBtn = document.getElementById('copy-email-btn');

    waitlistBtn?.addEventListener('click', () => {
      sound.playCassetteClick();
      this.waitlistModal?.classList.remove('hidden');
    });

    waitlistClose?.addEventListener('click', () => {
      sound.playCassetteClick();
      this.waitlistModal?.classList.add('hidden');
    });

    waitlistToContact?.addEventListener('click', () => {
      sound.playCassetteClick();
      this.waitlistModal?.classList.add('hidden');
      this.contactModal?.classList.remove('hidden');
    });

    contactBtn?.addEventListener('click', () => {
      sound.playCassetteClick();
      this.contactModal?.classList.remove('hidden');
    });

    contactClose?.addEventListener('click', () => {
      sound.playCassetteClick();
      this.contactModal?.classList.add('hidden');
    });

    copyEmailBtn?.addEventListener('click', () => {
      sound.playCoinInsert();
      void navigator.clipboard?.writeText(this.currentEmail).then(() => {
        const orig = copyEmailBtn.textContent;
        copyEmailBtn.textContent = 'COPIED! ✓';
        copyEmailBtn.classList.add('bg-emerald-400');
        setTimeout(() => {
          copyEmailBtn.textContent = orig;
          copyEmailBtn.classList.remove('bg-emerald-400');
        }, 2000);
      });
    });

    [this.waitlistModal, this.contactModal].forEach((m) => {
      m?.addEventListener('click', (e) => {
        if (e.target === m) {
          sound.playCassetteClick();
          m.classList.add('hidden');
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.waitlistModal?.classList.add('hidden');
        this.contactModal?.classList.add('hidden');
      }
    });

    portfolioStore.subscribeCommissions(() => this.syncWaitlistModal());
    portfolioStore.subscribeStatus(() => this.syncWaitlistModal());
    portfolioStore.subscribeSettings(() => this.syncContactModal());

    this.syncWaitlistModal();
    this.syncContactModal();
  }

  private syncWaitlistModal(): void {
    const statusBanner = document.getElementById('waitlist-status-banner');
    const statusTextEl = document.getElementById('waitlist-status-text');
    const slotsCountEl = document.getElementById('waitlist-slots-pill');
    const queueListEl = document.getElementById('waitlist-queue-list');
    const yearEl = document.getElementById('waitlist-year-subtitle');

    const status = portfolioStore.getTrafficLightState();
    const commissions = portfolioStore.getCommissions();
    const settings = portfolioStore.getSiteSettings();

    if (yearEl) {
      yearEl.textContent = `QUEUE & PRODUCTION PIPELINE // ${new Date().getFullYear()}`;
    }

    if (statusBanner && statusTextEl) {
      if (status === 'green') {
        statusBanner.className = 'bg-black/60 border border-emerald-500/50 rounded-2xl p-3 mb-4 flex items-center justify-between gap-2';
        statusTextEl.className = 'font-mono font-bold text-xs text-emerald-300';
        statusTextEl.textContent = 'STATUS: OPEN FOR COMMISSIONS';
      } else if (status === 'yellow') {
        statusBanner.className = 'bg-black/60 border border-amber-500/50 rounded-2xl p-3 mb-4 flex items-center justify-between gap-2';
        statusTextEl.className = 'font-mono font-bold text-xs text-amber-300';
        statusTextEl.textContent = 'STATUS: WAITLIST ONLY';
      } else {
        statusBanner.className = 'bg-black/60 border border-rose-500/50 rounded-2xl p-3 mb-4 flex items-center justify-between gap-2';
        statusTextEl.className = 'font-mono font-bold text-xs text-rose-300';
        statusTextEl.textContent = 'STATUS: SLOTS FULL (CLOSED)';
      }
    }

    if (slotsCountEl) {
      const total = settings?.waitlist_slots_total || 5;
      const activeCount = commissions.filter((c) => {
        const s = (c.status || '').toLowerCase();
        return !s.includes('done') && !s.includes('complete') && !s.includes('open');
      }).length;
      const openSlots = Math.max(0, total - activeCount);
      slotsCountEl.textContent = `${openSlots}/${total} SLOTS OPEN`;
    }

    if (queueListEl) {
      queueListEl.innerHTML = renderCommissionRows(commissions);
    }
  }

  private syncContactModal(): void {
    const settings = portfolioStore.getSiteSettings();
    const emailEl = document.getElementById('contact-email-text');
    const mailCta = document.getElementById('contact-mailto-cta') as HTMLAnchorElement | null;
    const socialsGrid = document.getElementById('contact-socials-grid');

    this.currentEmail = settings?.email || fallbackProfileData.email;
    if (emailEl) emailEl.textContent = this.currentEmail;
    if (mailCta) {
      mailCta.href = `mailto:${encodeURIComponent(this.currentEmail)}?subject=Motion%20Video%20Commission%20Inquiry`;
    }
    if (socialsGrid) {
      const socials =
        settings?.socials && settings.socials.length > 0 ? settings.socials : fallbackProfileData.socials;
      socialsGrid.innerHTML = renderContactSocials(socials);
    }
  }
}

export const navModals = new NavModalsController();
