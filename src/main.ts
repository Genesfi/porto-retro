import './styles/main.css';
import { sound } from './modules/audio';
import { cassetteDeck } from './modules/cassette';
import { draggableSystem } from './modules/draggable';
import { gachaponSystem } from './modules/gacha';
import { modal } from './modules/modal';
import { navModals } from './modules/modals';
import { profileSignpost } from './modules/profile';
import { sweetBoom3DRack } from './modules/stack3d/Stack3DRack';
import {
  fetchCommissionsFromSupabase,
  fetchPortfoliosFromSupabase,
  fetchSiteSettingsFromSupabase,
  getCachedCommissions,
  getCachedPortfolios,
  getCachedSiteSettings,
} from './services/supabase';
import { portfolioStore } from './state/portfolioStore';

async function bootApp(): Promise<void> {
  // 1. Instant 0ms cache hydration before live sync
  const cachedWorks = getCachedPortfolios();
  if (cachedWorks && cachedWorks.length > 0) {
    portfolioStore.setWorks(cachedWorks);
  }
  const cachedSettings = getCachedSiteSettings();
  if (cachedSettings) {
    portfolioStore.setSiteSettings(cachedSettings);
  }
  const cachedCommissions = getCachedCommissions();
  if (cachedCommissions) {
    portfolioStore.setCommissions(cachedCommissions);
  }

  // 2. Initialize interactive modules
  modal.init();
  profileSignpost.init();
  cassetteDeck.init();
  sweetBoom3DRack.init();
  gachaponSystem.init();
  draggableSystem.init();
  navModals.init();

  // 3. Live retro digital clock
  const timeDisplay = document.getElementById('retro-system-time');
  const updateTime = () => {
    if (!timeDisplay) return;
    const now = new Date();
    const hrs = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const secs = String(now.getSeconds()).padStart(2, '0');
    timeDisplay.textContent = `SYSTEM: ${hrs}:${mins}:${secs}`;
  };
  updateTime();
  window.setInterval(updateTime, 1000);

  // 4. Sound toggle button
  const soundBtn = document.getElementById('toggle-sound-btn');
  soundBtn?.addEventListener('click', () => {
    const isMuted = sound.toggleMute();
    soundBtn.textContent = isMuted ? '🔇 SFX OFF' : '🔊 SFX ON';
    soundBtn.classList.toggle('text-zinc-500', isMuted);
    soundBtn.classList.toggle('text-emerald-400', !isMuted);
  });

  // 5. Smooth anchor navigation
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId && targetId !== '#') {
        e.preventDefault();
        sound.playCassetteClick();
        const target = document.querySelector(targetId);
        target?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // 6. Parallel live Supabase sync
  const [worksResult, settingsResult, commissionsResult] = await Promise.allSettled([
    fetchPortfoliosFromSupabase(),
    fetchSiteSettingsFromSupabase(),
    fetchCommissionsFromSupabase(),
  ]);

  if (worksResult.status === 'fulfilled' && worksResult.value.length > 0) {
    portfolioStore.setWorks(worksResult.value);
  }
  if (settingsResult.status === 'fulfilled' && settingsResult.value) {
    portfolioStore.setSiteSettings(settingsResult.value);
  }
  if (commissionsResult.status === 'fulfilled' && commissionsResult.value) {
    portfolioStore.setCommissions(commissionsResult.value);
  }

  console.info('★ RETRO PORTFOLIO READY ★');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void bootApp();
  });
} else {
  void bootApp();
}
