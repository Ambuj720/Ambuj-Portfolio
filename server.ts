import express, { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export const PORTFOLIO_SUBFOLDERS = [
  'Graphic Design',
  'Logo Design',
  'Posters',
  'Social Media',
  'YouTube Thumbnails',
  'Video Editing',
  'Instagram Reels',
  'YouTube Shorts',
  'Profile Images',
] as const;

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{5,128}$/;

function isValidDriveId(id: string | undefined | null): id is string {
  return typeof id === 'string' && DRIVE_ID_REGEX.test(id);
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (token.length < 10 || token.length > 4096 || /\s/.test(token)) {
    return null;
  }
  return token;
}

function escapeDriveQueryString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max per media file
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image and video files are allowed.'));
    }
  },
});

async function driveJsonFetch(url: string, token: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });

  if (response.status === 204) {
    return { ok: true, status: 204, data: null };
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }
  return { ok: response.ok, status: response.status, data };
}

async function findFolderByName(token: string, name: string, parentId?: string): Promise<string | null> {
  const safeName = escapeDriveQueryString(name);
  const parentClause = parentId ? ` and '${parentId}' in parents` : '';
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${safeName}' and trashed = false${parentClause}`;
  const params = new URLSearchParams({
    q,
    fields: 'files(id, name)',
    pageSize: '1',
  });
  const res = await driveJsonFetch(`${DRIVE_API_BASE}/files?${params.toString()}`, token);
  if (!res.ok) {
    throw new Error(`Drive search failed (${res.status})`);
  }
  const files = (res.data as { files?: { id: string; name: string }[] })?.files || [];
  return files[0]?.id ?? null;
}

async function createFolder(token: string, name: string, parentId?: string): Promise<string> {
  const metadata: Record<string, unknown> = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    metadata.parents = [parentId];
  }
  const res = await driveJsonFetch(`${DRIVE_API_BASE}/files?fields=id,name`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata),
  });
  if (!res.ok) {
    throw new Error(`Failed to create folder "${name}" (${res.status})`);
  }
  return (res.data as { id: string }).id;
}

async function buildMultipartUploadBody(
  metadata: Record<string, unknown>,
  fileBuffer: Buffer,
  mimeType: string
): Promise<{ body: Buffer; boundary: string }> {
  const boundary = `ambuj_portfolio_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const metaPart = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    'utf-8'
  );
  const closingPart = Buffer.from(`\r\n--${boundary}--`, 'utf-8');
  return {
    body: Buffer.concat([metaPart, fileBuffer, closingPart]),
    boundary,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'ambuj-srivastava-portfolio',
      timestamp: new Date().toISOString(),
    });
  });

  // List folders in user's Google Drive so admin can choose an existing portfolio folder
  app.get('/api/drive/folders', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google Drive authorization token required.' });
      return;
    }

    try {
      const parentId = typeof req.query.parentId === 'string' ? req.query.parentId.trim() : '';
      let q = "mimeType = 'application/vnd.google-apps.folder' and trashed = false";
      if (parentId && isValidDriveId(parentId)) {
        q += ` and '${parentId}' in parents`;
      }
      const params = new URLSearchParams({
        q,
        fields: 'files(id, name, modifiedTime, parents)',
        orderBy: 'name',
        pageSize: '100',
      });
      const result = await driveJsonFetch(`${DRIVE_API_BASE}/files?${params.toString()}`, token);
      if (!result.ok) {
        res.status(result.status).json({ error: 'Unable to list Google Drive folders.', details: result.data });
        return;
      }
      res.json(result.data);
    } catch (err) {
      console.error('Drive folders list error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to list Google Drive folders.' });
    }
  });

  // Initialize or verify the Ambuj Srivastava Portfolio folder structure in Google Drive
  app.post('/api/drive/folders/setup', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google Drive authorization token required.' });
      return;
    }

    try {
      const requestedRootId =
        typeof req.body?.rootFolderId === 'string' ? req.body.rootFolderId.trim() : '';
      const requestedRootName =
        typeof req.body?.rootFolderName === 'string' && req.body.rootFolderName.trim().length > 0
          ? req.body.rootFolderName.trim().slice(0, 120)
          : 'Ambuj Srivastava Portfolio';

      let rootFolderId: string;
      let rootFolderName = requestedRootName;

      if (requestedRootId && isValidDriveId(requestedRootId)) {
        const verifyRes = await driveJsonFetch(
          `${DRIVE_API_BASE}/files/${requestedRootId}?fields=id,name,mimeType`,
          token
        );
        if (!verifyRes.ok) {
          res.status(400).json({ error: 'Selected Google Drive folder could not be accessed.' });
          return;
        }
        const meta = verifyRes.data as { id: string; name: string; mimeType: string };
        if (meta.mimeType !== 'application/vnd.google-apps.folder') {
          res.status(400).json({ error: 'Selected Drive item is not a folder.' });
          return;
        }
        rootFolderId = meta.id;
        rootFolderName = meta.name;
      } else {
        const existingRoot = await findFolderByName(token, rootFolderName);
        rootFolderId = existingRoot || (await createFolder(token, rootFolderName));
      }

      const subfolders: Record<string, string> = {};
      for (const subfolderName of PORTFOLIO_SUBFOLDERS) {
        const existingSub = await findFolderByName(token, subfolderName, rootFolderId);
        subfolders[subfolderName] =
          existingSub || (await createFolder(token, subfolderName, rootFolderId));
      }

      res.json({
        rootFolderId,
        rootFolderName,
        subfolders,
      });
    } catch (err) {
      console.error('Drive folder setup error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to set up portfolio folder structure in Google Drive.' });
    }
  });

  // List media files in Google Drive
  app.get('/api/drive/files', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google Drive authorization token required.' });
      return;
    }

    try {
      const folderId = typeof req.query.folderId === 'string' ? req.query.folderId.trim() : '';
      const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
      const mediaFilter = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';

      const clauses: string[] = ['trashed = false'];
      if (folderId && isValidDriveId(folderId)) {
        clauses.push(`'${folderId}' in parents`);
      }
      if (mediaFilter === 'image') {
        clauses.push("mimeType contains 'image/'");
      } else if (mediaFilter === 'video') {
        clauses.push("mimeType contains 'video/'");
      } else {
        clauses.push("(mimeType contains 'image/' or mimeType contains 'video/')");
      }
      if (search) {
        clauses.push(`name contains '${escapeDriveQueryString(search)}'`);
      }

      const params = new URLSearchParams({
        q: clauses.join(' and '),
        fields:
          'files(id, name, mimeType, size, modifiedTime, thumbnailLink, webViewLink, webContentLink, parents, shared)',
        orderBy: 'modifiedTime desc',
        pageSize: '100',
      });

      const result = await driveJsonFetch(`${DRIVE_API_BASE}/files?${params.toString()}`, token);
      if (!result.ok) {
        res.status(result.status).json({ error: 'Unable to fetch files from Google Drive.', details: result.data });
        return;
      }
      res.json(result.data);
    } catch (err) {
      console.error('Drive files list error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to load Google Drive files.' });
    }
  });

  // Upload a new image or video to Google Drive (PRIVATE by default)
  app.post('/api/drive/upload', upload.single('file'), async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google Drive authorization token required.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No media file provided.' });
      return;
    }

    try {
      const folderId = typeof req.body?.folderId === 'string' ? req.body.folderId.trim() : '';
      const safeName = (file.originalname || 'untitled-media').replace(/[\r\n]/g, '').slice(0, 180);
      const metadata: Record<string, unknown> = {
        name: safeName,
        mimeType: file.mimetype,
      };
      if (folderId && isValidDriveId(folderId)) {
        metadata.parents = [folderId];
      }

      const { body, boundary } = await buildMultipartUploadBody(metadata, file.buffer, file.mimetype);
      const uploadUrl = `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink,webContentLink,parents,shared`;
      const uploadRes = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: new Uint8Array(body),
      });

      const responseData = await uploadRes.json();
      if (!uploadRes.ok) {
        res.status(uploadRes.status).json({ error: 'Google Drive upload failed.', details: responseData });
        return;
      }

      res.status(201).json(responseData);
    } catch (err) {
      console.error('Drive upload error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to upload file to Google Drive.' });
    }
  });

  // Replace an existing Google Drive file's binary content while preserving its file ID
  app.put('/api/drive/files/:fileId', upload.single('file'), async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google Drive authorization token required.' });
      return;
    }

    const { fileId } = req.params;
    if (!isValidDriveId(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Replacement media file is required.' });
      return;
    }

    try {
      const safeName = (file.originalname || 'updated-media').replace(/[\r\n]/g, '').slice(0, 180);
      const { body, boundary } = await buildMultipartUploadBody(
        { name: safeName, mimeType: file.mimetype },
        file.buffer,
        file.mimetype
      );

      const replaceUrl = `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink,webContentLink,parents,shared`;
      const replaceRes = await fetch(replaceUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: new Uint8Array(body),
      });

      const responseData = await replaceRes.json();
      if (!replaceRes.ok) {
        res.status(replaceRes.status).json({ error: 'Failed to replace Drive file.', details: responseData });
        return;
      }
      res.json(responseData);
    } catch (err) {
      console.error('Drive replace error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to replace file in Google Drive.' });
    }
  });

  // Delete a file from Google Drive
  app.delete('/api/drive/files/:fileId', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google Drive authorization token required.' });
      return;
    }

    const { fileId } = req.params;
    if (!isValidDriveId(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID.' });
      return;
    }

    try {
      const delRes = await driveJsonFetch(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`,
        token,
        { method: 'DELETE' }
      );
      if (!delRes.ok) {
        res.status(delRes.status).json({ error: 'Failed to delete Google Drive file.', details: delRes.data });
        return;
      }
      res.json({ deleted: true, fileId });
    } catch (err) {
      console.error('Drive delete error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to delete file from Google Drive.' });
    }
  });

  // Toggle public viewing visibility on a Google Drive file (only published projects should be public)
  app.post('/api/drive/files/:fileId/visibility', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google Drive authorization token required.' });
      return;
    }

    const { fileId } = req.params;
    if (!isValidDriveId(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID.' });
      return;
    }

    const isPublic = Boolean(req.body?.isPublic);

    try {
      if (isPublic) {
        const permRes = await driveJsonFetch(
          `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/permissions`,
          token,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'reader', type: 'anyone' }),
          }
        );
        if (!permRes.ok) {
          res.status(permRes.status).json({ error: 'Failed to grant public viewing permission.', details: permRes.data });
          return;
        }
        res.json({ fileId, isPublic: true });
      } else {
        const listRes = await driveJsonFetch(
          `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/permissions?fields=permissions(id,type,role)`,
          token
        );
        if (!listRes.ok) {
          res.status(listRes.status).json({ error: 'Failed to inspect Drive permissions.', details: listRes.data });
          return;
        }
        const permissions = (listRes.data as { permissions?: { id: string; type: string }[] })?.permissions || [];
        for (const perm of permissions) {
          if (perm.type === 'anyone' && perm.id) {
            await driveJsonFetch(
              `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/permissions/${encodeURIComponent(perm.id)}`,
              token,
              { method: 'DELETE' }
            );
          }
        }
        res.json({ fileId, isPublic: false });
      }
    } catch (err) {
      console.error('Drive visibility error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to update Drive file visibility.' });
    }
  });

  // Stream Drive media safely (authenticated admin preview for private files, or public stream for published files)
  app.get('/api/media/drive/:fileId', async (req: Request, res: Response) => {
    const { fileId } = req.params;
    if (!isValidDriveId(fileId)) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }

    const token = extractBearerToken(req);
    const rangeHeader = req.headers.range;

    try {
      let targetUrl: string;
      const headers: Record<string, string> = {};
      if (token) {
        targetUrl = `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`;
        headers.Authorization = `Bearer ${token}`;
      } else {
        targetUrl = `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w2000`;
      }
      if (rangeHeader) {
        headers.Range = rangeHeader;
      }

      let upstream = await fetch(targetUrl, { headers, redirect: 'follow' });

      // Fallback for public non-image streams (e.g., published MP4 video)
      if (!token && !upstream.ok) {
        upstream = await fetch(
          `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
          { headers, redirect: 'follow' }
        );
      }

      if (!upstream.ok) {
        res.status(upstream.status).json({ error: 'Media unavailable or private.' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);
      const acceptRanges = upstream.headers.get('accept-ranges');
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      res.setHeader('Cache-Control', token ? 'private, max-age=120' : 'public, max-age=3600');

      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.send(buffer);
    } catch (err) {
      console.error('Media proxy error:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Unable to load Drive media.' });
    }
  });

  // Multer & API error handler
  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: `Upload error: ${err.message}` });
      return;
    }
    if (err && _req.path.startsWith('/api/')) {
      res.status(400).json({ error: err.message || 'Bad request' });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ambuj Srivastava Portfolio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server boot failed:', err);
  process.exit(1);
});
