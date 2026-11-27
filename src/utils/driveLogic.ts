import { DriveFileItem, MediaType } from '../types';

export function mapCategoryToDriveSubfolder(category: string): string {
  switch (category) {
    case 'Logo Design':
      return 'Logo Design';
    case 'Poster Design':
      return 'Posters';
    case 'Social Media Creatives':
      return 'Social Media';
    case 'YouTube Thumbnails':
      return 'YouTube Thumbnails';
    case 'Instagram Reels':
      return 'Instagram Reels';
    case 'YouTube Shorts':
      return 'YouTube Shorts';
    case 'Video Editing':
    case 'Promotional Videos':
      return 'Video Editing';
    case 'Brand Identity':
    case 'Graphic Design':
    default:
      return 'Graphic Design';
  }
}

export function classifyDriveMimeType(mimeType: string): MediaType {
  return mimeType.startsWith('video/') ? 'video' : 'image';
}

export function formatFileSize(sizeBytes?: string | number): string {
  const bytes = typeof sizeBytes === 'string' ? Number(sizeBytes) : sizeBytes;
  if (!bytes || Number.isNaN(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function filterDriveFiles(
  files: DriveFileItem[],
  options: { search?: string; mediaType?: 'all' | 'image' | 'video' } = {}
): DriveFileItem[] {
  const search = (options.search || '').trim().toLowerCase();
  const mediaType = options.mediaType || 'all';

  return files.filter((file) => {
    const fileType = classifyDriveMimeType(file.mimeType);
    if (mediaType !== 'all' && fileType !== mediaType) {
      return false;
    }
    if (search && !file.name.toLowerCase().includes(search)) {
      return false;
    }
    return true;
  });
}

export function extractProjectDriveFileIds(project: {
  coverDriveFileId?: string;
  mediaDriveFileId?: string;
  gallery?: { driveFileId?: string }[];
}): string[] {
  const ids = new Set<string>();
  if (project.coverDriveFileId) ids.add(project.coverDriveFileId);
  if (project.mediaDriveFileId) ids.add(project.mediaDriveFileId);
  for (const item of project.gallery || []) {
    if (item.driveFileId) ids.add(item.driveFileId);
  }
  return Array.from(ids);
}
