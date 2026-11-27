export type MediaType = 'image' | 'video';
export type AspectRatio = '16:9' | '4:3' | '3:4' | '9:16' | '1:1';
export type InquiryStatus = 'new' | 'read' | 'archived';

export interface ProjectGalleryItem {
  url: string;
  driveFileId: string;
  mediaType: MediaType;
  caption: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  mediaType: MediaType;
  coverImageUrl: string;
  coverDriveFileId: string;
  mediaUrl: string;
  mediaDriveFileId: string;
  gallery: ProjectGalleryItem[];
  aspectRatio: AspectRatio;
  clientOrContext: string;
  year: string;
  toolsUsed: string[];
  featured: boolean;
  published: boolean;
  order: number;
  createdAt?: string | number | null;
  updatedAt?: string | number | null;
  isStarterSeed?: boolean;
}

export interface ServiceItem {
  title: string;
  description: string;
  category: string;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  period: string;
  description: string;
}

export interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  details: string;
}

export interface AchievementItem {
  title: string;
  year: string;
  description: string;
}

export interface SocialLinks {
  whatsapp: string;
  email: string;
  instagram: string;
  youtube: string;
  linkedin: string;
}

export interface SiteSettings {
  ownerName: string;
  profession: string;
  heroHeading: string;
  heroSubtitle: string;
  shortIntro: string;
  aboutBio: string;
  profileImageUrl: string;
  profileDriveFileId: string;
  location: string;
  availabilityNote: string;
  skills: string[];
  software: string[];
  services: ServiceItem[];
  experience: ExperienceItem[];
  education: EducationItem[];
  achievements: AchievementItem[];
  categories: string[];
  socialLinks: SocialLinks;
}

export interface AdminDriveConfig {
  rootFolderId: string;
  rootFolderName: string;
  subfolders: Record<string, string>;
  connectedEmail: string;
}

export interface Inquiry {
  id: string;
  senderName: string;
  senderEmail: string;
  projectType: string;
  budgetOrTimeline: string;
  message: string;
  status: InquiryStatus;
  createdAt?: string | number | null;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  parents?: string[];
  shared?: boolean;
}

export interface DriveFolderItem {
  id: string;
  name: string;
  modifiedTime?: string;
  parents?: string[];
}

export type PublicRoute =
  | 'home'
  | 'portfolio'
  | 'graphic-design'
  | 'video-editing'
  | 'reels-shorts'
  | 'youtube-thumbnails'
  | 'project'
  | 'about'
  | 'contact'
  | 'admin';
