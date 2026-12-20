import type { Timestamp } from 'firebase/firestore';

export type PageId =
  | 'home'
  | 'announcements'
  | 'stats'
  | 'dossiers'
  | 'missions'
  | 'social'
  | 'confessions'
  | 'products'
  | 'water-army'
  | 'tax-salary'
  | 'admin';

export interface PlayerAccount {
  usernameKey: string;
  displayUsername: string;
  balance: number;
  points: number;
  status: 'active' | 'suspended';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ArtistStats {
  nhanSac: number; // Nhan sắc
  dienXuat: number; // Diễn xuất
  caHat: number; // Ca hát
  vuDao: number; // Vũ đạo
  tiengTam: number; // Tiếng tăm / Hào quang
  giaoTiep: number; // EQ / Ứng xử
  mayMan: number; // Vận khí tài nguyên
}

export interface StatRequest {
  id: string;
  ocName: string;
  role: string;
  agency: string;
  requesterKey: string;
  status: 'pending' | 'rolled' | 'rejected';
  stats?: ArtistStats;
  totalScore?: number;
  tier?: string;
  adminNote?: string;
  dossierUsed: boolean;
  createdAt?: Timestamp;
  rolledAt?: Timestamp;
}

export type DossierType = 'artist' | 'enterprise' | 'other';

export interface Dossier {
  id: string;
  type: DossierType;
  status: 'pending' | 'approved' | 'rejected';
  ownerKey: string;
  displayName: string;
  statRequestId?: string;
  fields: Record<string, string>;
  avatarUrl?: string;
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AnnouncementCategory = 'general' | 'rules' | 'event' | 'finance' | 'update';

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  body: string;
  pinned: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type MissionCategory = 'personal' | 'enterprise' | 'artist' | 'event' | 'other';

export interface Mission {
  id: string;
  title: string;
  category: MissionCategory;
  reward: string;
  deadline?: string;
  description: string;
  status: 'open' | 'closed';
  createdAt?: Timestamp;
}

export interface MissionComment {
  id: string;
  missionId: string;
  dossierId: string;
  ocName: string;
  ocType: DossierType;
  note: string;
  createdAt?: Timestamp;
}

export type SocialPostType = 'status' | 'photo' | 'statement' | 'promotion' | 'trending';
export type SocialRole = 'artist' | 'enterprise' | 'other' | 'media';

export interface SocialPost {
  id: string;
  ocName: string;
  ocHandle: string;
  ocRole: SocialRole;
  postType: SocialPostType;
  hashtags?: string;
  content: string;
  mediaUrl?: string;
  likes: number;
  waterArmyBoost: boolean;
  createdAt?: Timestamp;
}

export type ConfessionTone = 'praise' | 'expose' | 'rumor' | 'vent' | 'support';

export interface Confession {
  id: string;
  code: string;
  tone: ConfessionTone;
  targetName?: string;
  content: string;
  status: 'visible' | 'hidden';
  waterArmyBoost: boolean;
  createdAt?: Timestamp;
}

export type ProductCategory =
  | 'music'
  | 'film'
  | 'trailer_music'
  | 'trailer_film'
  | 'variety'
  | 'event'
  | 'magazine'
  | 'brand'
  | 'weekly';

export interface Product {
  id: string;
  category: ProductCategory;
  title: string;
  creatorOc: string;
  agency?: string;
  releaseDate: string;
  details: string;
  coverUrl?: string;
  linkUrl?: string;
  status: 'pending' | 'published' | 'rejected';
  createdAt?: Timestamp;
}

export type WaterArmyTargetSource = 'social' | 'confession' | 'product' | 'other';
export type WaterArmyDirection = 'boost' | 'defame' | 'clean' | 'trend';

export interface WaterArmyOrder {
  id: string;
  receiptCode: string;
  playerUsernameKey: string;
  ocName: string;
  packageId: string;
  packageName: string;
  paymentMethod: 'balance' | 'points';
  price: number;
  targetSource: WaterArmyTargetSource;
  targetRef: string;
  direction: WaterArmyDirection;
  brief: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: Timestamp;
  reviewedAt?: Timestamp;
}

export interface OrderStatusNotice {
  receiptCode: string;
  status: 'pending' | 'approved' | 'rejected';
  note: string;
  packageName: string;
  updatedAt?: Timestamp;
}

export interface TaxSalaryRecord {
  id: string;
  playerUsernameKey: string;
  ocName: string;
  entryType: 'salary' | 'tax' | 'bonus' | 'fine';
  currencyType: 'balance' | 'points';
  grossAmount: number;
  taxRate: number;
  netAmount: number;
  period: string;
  note?: string;
  appliedToAccount: boolean;
  createdAt?: Timestamp;
}
