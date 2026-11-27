import { DriveFileItem, DriveFolderItem } from '../types';

export interface DriveFolderSetupResult {
  rootFolderId: string;
  rootFolderName: string;
  subfolders: Record<string, string>;
}

async function authorizedJson<T>(url: string, token: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || `Drive request failed (${res.status})`);
  }
  return payload as T;
}

export async function listDriveFolders(
  token: string,
  parentId?: string
): Promise<DriveFolderItem[]> {
  const qs = parentId ? `?parentId=${encodeURIComponent(parentId)}` : '';
  const data = await authorizedJson<{ files?: DriveFolderItem[] }>(`/api/drive/folders${qs}`, token);
  return data.files || [];
}

export async function setupPortfolioDriveFolders(
  token: string,
  options: { rootFolderId?: string; rootFolderName?: string } = {}
): Promise<DriveFolderSetupResult> {
  return authorizedJson<DriveFolderSetupResult>('/api/drive/folders/setup', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
}

export async function listDriveFiles(
  token: string,
  options: { folderId?: string; search?: string; type?: 'all' | 'image' | 'video' } = {}
): Promise<DriveFileItem[]> {
  const params = new URLSearchParams();
  if (options.folderId) params.set('folderId', options.folderId);
  if (options.search) params.set('search', options.search);
  if (options.type) params.set('type', options.type);
  const data = await authorizedJson<{ files?: DriveFileItem[] }>(
    `/api/drive/files?${params.toString()}`,
    token
  );
  return data.files || [];
}

export function uploadDriveFileWithProgress(
  token: string,
  file: File,
  folderId: string,
  onProgress?: (percent: number) => void
): Promise<DriveFileItem> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId) {
      formData.append('folderId', folderId);
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/drive/upload');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          resolve(parsed as DriveFileItem);
        } else {
          reject(new Error(parsed?.error || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Unexpected response while uploading to Google Drive.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading to Google Drive.'));
    xhr.send(formData);
  });
}

export function replaceDriveFileWithProgress(
  token: string,
  fileId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<DriveFileItem> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `/api/drive/files/${encodeURIComponent(fileId)}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          resolve(parsed as DriveFileItem);
        } else {
          reject(new Error(parsed?.error || `Replace failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Unexpected response while replacing Drive file.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while replacing Drive file.'));
    xhr.send(formData);
  });
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  await authorizedJson(`/api/drive/files/${encodeURIComponent(fileId)}`, token, {
    method: 'DELETE',
  });
}

export async function setDriveFileVisibility(
  token: string,
  fileId: string,
  isPublic: boolean
): Promise<void> {
  await authorizedJson(`/api/drive/files/${encodeURIComponent(fileId)}/visibility`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isPublic }),
  });
}

export async function fetchAuthenticatedDriveBlobUrl(
  token: string,
  fileId: string
): Promise<string> {
  const res = await fetch(`/api/media/drive/${encodeURIComponent(fileId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Could not load private Drive preview.');
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
