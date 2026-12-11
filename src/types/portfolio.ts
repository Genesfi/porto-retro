export type TrafficLightState = 'green' | 'yellow' | 'red';

export interface SocialLink {
  name?: string;
  platform?: string;
  url?: string;
  link?: string;
  icon?: string;
  label?: string;
}

export interface ProfileData {
  name: string;
  handle: string;
  badgeId: string;
  seasonBadge: string;
  title: string;
  subtitle: string;
  bio: string;
  avatar: string;
  email: string;
  trafficLightState: TrafficLightState;
  socials: SocialLink[];
}

export interface WorkItem {
  id: string;
  side: 'SIDE-A' | 'SIDE-B';
  trackNo: string;
  spineCode: string;
  title: string;
  subTitle?: string;
  artist: string;
  category: string;
  year: string;
  role: string;
  duration?: string;
  themeColor: string;
  accentColor: string;
  youtubeId: string;
  thumbnailUrl: string;
  description: string;
  tools?: string[];
  tags?: string[];
  featuredInGacha?: boolean;
  gachaRarity?: string;
}

export interface SiteSettings {
  id?: number;
  about_name?: string;
  about_role?: string;
  about_text?: string;
  about_photo_url?: string;
  email?: string;
  socials?: SocialLink[];
  commission_status?: TrafficLightState;
  waitlist_slots_total?: number;
}

export interface CommissionItem {
  id: string | number;
  title?: string;
  project_name?: string;
  client_name?: string;
  status?: string;
  progress?: number;
  created_at?: string;
}
