export type AppCategory = "teacher" | "office" | "webapp";

export interface ChangelogEntry {
  version: string;
  date: string;
  notes: string[];
}

export interface AppScreenshot {
  src: string;
  caption: string;
}

export interface AppFaq {
  q: string;
  a: string;
}

export interface AppItem {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: AppCategory;
  platform: string;
  version: string;
  fileSize: string;
  badge: string;
  downloadUrl: string;
  liveUrl: string;
  githubRepo: string;
  sha256: string;
  virustotalUrl: string;
  requirements: string;
  features: string[];
  screenshots?: AppScreenshot[];
  demoVideoUrl?: string;
  faq?: AppFaq[];
  relatedSlugs?: string[];
  changelog: ChangelogEntry[];
  downloads: number;
  published: boolean;
  updatedAt: string;
}

export type FeedbackKind = "bug" | "feature" | "question";
export type FeedbackStatus = "new" | "in_progress" | "done";

export interface FeedbackItem {
  id: string;
  appSlug: string;
  senderName: string;
  contact: string;
  kind: FeedbackKind;
  message: string;
  status: FeedbackStatus;
  isPublic?: boolean;
  votes?: number;
  createdAt: string;
}

export interface RoadmapItem {
  id: string;
  appSlug: string;
  kind: FeedbackKind;
  message: string;
  status: FeedbackStatus;
  votes: number;
  isBuiltIn?: boolean;
}

export interface SiteSettings {
  announcement: string;
  announcementActive: boolean;
  updatedAt: string;
}

export interface StoreData {
  apps: AppItem[];
  feedback: FeedbackItem[];
  settings: SiteSettings;
}
