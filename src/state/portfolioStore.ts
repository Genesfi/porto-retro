import { fallbackProfileData, fallbackWorksData } from '../data/fallback';
import type { CommissionItem, SiteSettings, TrafficLightState, WorkItem } from '../types/portfolio';

type Listener = () => void;
type OpenCassetteHandler = (work: WorkItem, isGacha?: boolean) => void;
type OpenTheaterHandler = (work: WorkItem) => void;

class PortfolioStore {
  private works: WorkItem[] = fallbackWorksData;
  private siteSettings: SiteSettings | null = null;
  private commissions: CommissionItem[] = [];
  private trafficLightState: TrafficLightState = fallbackProfileData.trafficLightState;
  private worksListeners = new Set<Listener>();
  private settingsListeners = new Set<Listener>();
  private commissionsListeners = new Set<Listener>();
  private statusListeners = new Set<Listener>();
  private openCassetteHandler: OpenCassetteHandler | null = null;
  private openTheaterHandler: OpenTheaterHandler | null = null;

  getWorks(): WorkItem[] {
    return this.works;
  }

  setWorks(nextWorks: WorkItem[]): void {
    if (!Array.isArray(nextWorks) || nextWorks.length === 0) return;
    this.works = nextWorks;
    this.worksListeners.forEach((fn) => fn());
  }

  subscribeWorks(fn: Listener): () => void {
    this.worksListeners.add(fn);
    return () => this.worksListeners.delete(fn);
  }

  getSiteSettings(): SiteSettings | null {
    return this.siteSettings;
  }

  setSiteSettings(settings: SiteSettings | null): void {
    if (!settings) return;
    this.siteSettings = settings;
    if (
      settings.commission_status === 'green' ||
      settings.commission_status === 'yellow' ||
      settings.commission_status === 'red'
    ) {
      this.trafficLightState = settings.commission_status;
      this.statusListeners.forEach((fn) => fn());
    }
    this.settingsListeners.forEach((fn) => fn());
  }

  subscribeSettings(fn: Listener): () => void {
    this.settingsListeners.add(fn);
    return () => this.settingsListeners.delete(fn);
  }

  getCommissions(): CommissionItem[] {
    return this.commissions;
  }

  setCommissions(items: CommissionItem[] | null): void {
    if (!Array.isArray(items)) return;
    this.commissions = items;
    this.commissionsListeners.forEach((fn) => fn());
  }

  subscribeCommissions(fn: Listener): () => void {
    this.commissionsListeners.add(fn);
    return () => this.commissionsListeners.delete(fn);
  }

  getTrafficLightState(): TrafficLightState {
    return this.trafficLightState;
  }

  setTrafficLightState(state: TrafficLightState): void {
    this.trafficLightState = state;
    this.statusListeners.forEach((fn) => fn());
  }

  subscribeStatus(fn: Listener): () => void {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  registerCassetteOpener(handler: OpenCassetteHandler): void {
    this.openCassetteHandler = handler;
  }

  openInCassette(work: WorkItem, isGacha = false): void {
    this.openCassetteHandler?.(work, isGacha);
  }

  registerTheaterOpener(handler: OpenTheaterHandler): void {
    this.openTheaterHandler = handler;
  }

  openInTheater(work: WorkItem): void {
    this.openTheaterHandler?.(work);
  }
}

export const portfolioStore = new PortfolioStore();
