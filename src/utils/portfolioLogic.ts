import {
  GRAPHIC_DESIGN_CATEGORIES,
  REELS_SHORTS_CATEGORIES,
  VIDEO_EDITING_CATEGORIES,
} from '../data/defaults';
import { Inquiry, MediaType, Project } from '../types';

export type PortfolioSectionFilter =
  | 'all'
  | 'graphic-design'
  | 'video-editing'
  | 'reels-shorts'
  | 'youtube-thumbnails';

export interface ProjectFilterOptions {
  category?: string;
  section?: PortfolioSectionFilter;
  search?: string;
  includeDrafts?: boolean;
  featuredOnly?: boolean;
}

export function slugifyTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, 140) || `project-${Date.now()}`;
}

export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    if (a.order !== b.order) {
      return a.order - b.order;
    }
    return a.title.localeCompare(b.title);
  });
}

export function matchesSection(category: string, section: PortfolioSectionFilter): boolean {
  if (section === 'all') return true;
  if (section === 'graphic-design') {
    return GRAPHIC_DESIGN_CATEGORIES.includes(category);
  }
  if (section === 'video-editing') {
    return VIDEO_EDITING_CATEGORIES.includes(category);
  }
  if (section === 'reels-shorts') {
    return REELS_SHORTS_CATEGORIES.includes(category);
  }
  if (section === 'youtube-thumbnails') {
    return category === 'YouTube Thumbnails';
  }
  return true;
}

export function filterProjects(projects: Project[], options: ProjectFilterOptions = {}): Project[] {
  const {
    category = 'All',
    section = 'all',
    search = '',
    includeDrafts = false,
    featuredOnly = false,
  } = options;

  const normalizedSearch = search.trim().toLowerCase();

  return sortProjects(projects).filter((project) => {
    if (!includeDrafts && !project.published) return false;
    if (featuredOnly && !project.featured) return false;
    if (!matchesSection(project.category, section)) return false;
    if (category && category !== 'All' && project.category !== category) return false;

    if (normalizedSearch) {
      const haystack = [
        project.title,
        project.description,
        project.category,
        project.clientOrContext,
        project.year,
        ...project.tags,
        ...project.toolsUsed,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedSearch)) return false;
    }

    return true;
  });
}

export function reorderProjects(
  projects: Project[],
  projectId: string,
  direction: 'up' | 'down'
): Project[] {
  const ordered = sortProjects(projects);
  const index = ordered.findIndex((item) => item.id === projectId);
  if (index === -1) return ordered;

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= ordered.length) return ordered;

  const next = [...ordered];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);

  return next.map((item, idx) => ({
    ...item,
    order: idx,
  }));
}

export function sanitizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildWhatsappUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return sanitizeExternalUrl(trimmed);
  }
  const digits = trimmed.replace(/[^\d]/g, '');
  return digits.length >= 8 ? `https://wa.me/${digits}` : '';
}

export function resolveDriveImageUrl(driveFileId: string): string {
  if (!driveFileId || !/^[a-zA-Z0-9_-]{5,128}$/.test(driveFileId)) return '';
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveFileId)}=w1600`;
}

export function resolveDriveVideoEmbedUrl(driveFileId: string): string {
  if (!driveFileId || !/^[a-zA-Z0-9_-]{5,128}$/.test(driveFileId)) return '';
  return `https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/preview`;
}

export function resolveProjectDisplayUrl(
  url: string,
  driveFileId: string,
  mediaType: MediaType
): { src: string; isDriveEmbed: boolean } {
  if (driveFileId && /^[a-zA-Z0-9_-]{5,128}$/.test(driveFileId)) {
    if (mediaType === 'video') {
      return { src: resolveDriveVideoEmbedUrl(driveFileId), isDriveEmbed: true };
    }
    return { src: resolveDriveImageUrl(driveFileId), isDriveEmbed: false };
  }
  const safeUrl = sanitizeExternalUrl(url);
  return { src: safeUrl, isDriveEmbed: false };
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateProjectDraft(draft: Partial<Project>): ValidationResult {
  const errors: Record<string, string> = {};
  const title = (draft.title || '').trim();
  if (title.length < 2) {
    errors.title = 'Project title must be at least 2 characters.';
  } else if (title.length > 160) {
    errors.title = 'Project title cannot exceed 160 characters.';
  }

  const category = (draft.category || '').trim();
  if (!category) {
    errors.category = 'Please select a portfolio category.';
  }

  const description = (draft.description || '').trim();
  if (description.length > 4000) {
    errors.description = 'Description cannot exceed 4,000 characters.';
  }

  if ((draft.tags || []).length > 15) {
    errors.tags = 'Maximum 15 tags per project.';
  }

  if ((draft.toolsUsed || []).length > 15) {
    errors.toolsUsed = 'Maximum 15 tools per project.';
  }

  const hasCover = Boolean((draft.coverImageUrl || '').trim() || (draft.coverDriveFileId || '').trim());
  const hasMedia = Boolean((draft.mediaUrl || '').trim() || (draft.mediaDriveFileId || '').trim());
  if (!hasCover && !hasMedia) {
    errors.media = 'Please attach a cover image or upload media from Google Drive.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateInquiryForm(
  form: Pick<Inquiry, 'senderName' | 'senderEmail' | 'projectType' | 'budgetOrTimeline' | 'message'>
): ValidationResult {
  const errors: Record<string, string> = {};
  const name = form.senderName.trim();
  const email = form.senderEmail.trim();
  const projectType = form.projectType.trim();
  const message = form.message.trim();

  if (name.length < 2) {
    errors.senderName = 'Please enter your name (at least 2 characters).';
  } else if (name.length > 120) {
    errors.senderName = 'Name must be 120 characters or fewer.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.senderEmail = 'Please enter a valid email address.';
  } else if (email.length > 200) {
    errors.senderEmail = 'Email must be 200 characters or fewer.';
  }

  if (!projectType) {
    errors.projectType = 'Please choose a project type.';
  }

  if (message.length < 10) {
    errors.message = 'Please share a brief overview (at least 10 characters).';
  } else if (message.length > 3000) {
    errors.message = 'Message must be 3,000 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
