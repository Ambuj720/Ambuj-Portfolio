import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_SITE_SETTINGS, STARTER_PROJECTS } from '../data/defaults';
import { AdminDriveConfig, Inquiry, InquiryStatus, Project, SiteSettings } from '../types';
import { slugifyTitle, sortProjects } from '../utils/portfolioLogic';
import { db, handleFirestoreError, OperationType } from './firebase';

function formatTimestamp(ts: unknown): string | null {
  if (!ts) return null;
  if (ts instanceof Timestamp) return ts.toDate().toISOString();
  if (typeof ts === 'string') return ts;
  return null;
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings) => void,
  onError?: (err: Error) => void
) {
  const ref = doc(db, 'site_settings', 'main');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_SITE_SETTINGS);
        return;
      }
      const raw = snapshot.data();
      onData({
        ...DEFAULT_SITE_SETTINGS,
        ...raw,
        socialLinks: {
          ...DEFAULT_SITE_SETTINGS.socialLinks,
          ...(raw.socialLinks || {}),
        },
        skills: Array.isArray(raw.skills) ? raw.skills : DEFAULT_SITE_SETTINGS.skills,
        software: Array.isArray(raw.software) ? raw.software : DEFAULT_SITE_SETTINGS.software,
        services: Array.isArray(raw.services) ? raw.services : DEFAULT_SITE_SETTINGS.services,
        experience: Array.isArray(raw.experience) ? raw.experience : [],
        education: Array.isArray(raw.education) ? raw.education : [],
        achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
        categories: Array.isArray(raw.categories) && raw.categories.length > 0
          ? raw.categories
          : DEFAULT_SITE_SETTINGS.categories,
      });
    },
    (error) => {
      console.error('site_settings listener error:', error);
      onData(DEFAULT_SITE_SETTINGS);
      onError?.(error);
    }
  );
}

export function subscribePublicProjects(
  onData: (projects: Project[], hasLiveDocs: boolean) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'projects'), where('published', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(STARTER_PROJECTS, false);
        return;
      }
      const docs: Project[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          slug: String(data.slug || d.id),
          description: String(data.description || ''),
          category: String(data.category || 'Graphic Design'),
          tags: Array.isArray(data.tags) ? data.tags : [],
          mediaType: data.mediaType === 'video' ? 'video' : 'image',
          coverImageUrl: String(data.coverImageUrl || ''),
          coverDriveFileId: String(data.coverDriveFileId || ''),
          mediaUrl: String(data.mediaUrl || ''),
          mediaDriveFileId: String(data.mediaDriveFileId || ''),
          gallery: Array.isArray(data.gallery) ? data.gallery : [],
          aspectRatio: data.aspectRatio || '4:3',
          clientOrContext: String(data.clientOrContext || ''),
          year: String(data.year || ''),
          toolsUsed: Array.isArray(data.toolsUsed) ? data.toolsUsed : [],
          featured: Boolean(data.featured),
          published: Boolean(data.published),
          order: typeof data.order === 'number' ? data.order : 0,
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(sortProjects(docs), true);
    },
    (error) => {
      console.error('public projects listener error:', error);
      onData(STARTER_PROJECTS, false);
      onError?.(error);
    }
  );
}

export function subscribeAllProjectsAdmin(
  onData: (projects: Project[]) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    collection(db, 'projects'),
    (snapshot) => {
      const docs: Project[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          slug: String(data.slug || d.id),
          description: String(data.description || ''),
          category: String(data.category || 'Graphic Design'),
          tags: Array.isArray(data.tags) ? data.tags : [],
          mediaType: data.mediaType === 'video' ? 'video' : 'image',
          coverImageUrl: String(data.coverImageUrl || ''),
          coverDriveFileId: String(data.coverDriveFileId || ''),
          mediaUrl: String(data.mediaUrl || ''),
          mediaDriveFileId: String(data.mediaDriveFileId || ''),
          gallery: Array.isArray(data.gallery) ? data.gallery : [],
          aspectRatio: data.aspectRatio || '4:3',
          clientOrContext: String(data.clientOrContext || ''),
          year: String(data.year || ''),
          toolsUsed: Array.isArray(data.toolsUsed) ? data.toolsUsed : [],
          featured: Boolean(data.featured),
          published: Boolean(data.published),
          order: typeof data.order === 'number' ? data.order : 0,
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(sortProjects(docs));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'projects');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeAdminDriveConfig(
  onData: (config: AdminDriveConfig | null) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    doc(db, 'admin_config', 'drive'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      onData({
        rootFolderId: String(data.rootFolderId || ''),
        rootFolderName: String(data.rootFolderName || 'Ambuj Srivastava Portfolio'),
        subfolders: (data.subfolders as Record<string, string>) || {},
        connectedEmail: String(data.connectedEmail || ''),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'admin_config/drive');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeInquiriesAdmin(
  onData: (inquiries: Inquiry[]) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    collection(db, 'inquiries'),
    (snapshot) => {
      const list: Inquiry[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            senderName: String(data.senderName || ''),
            senderEmail: String(data.senderEmail || ''),
            projectType: String(data.projectType || ''),
            budgetOrTimeline: String(data.budgetOrTimeline || ''),
            message: String(data.message || ''),
            status: (data.status as InquiryStatus) || 'new',
            createdAt: formatTimestamp(data.createdAt),
          };
        })
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'inquiries');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'site_settings/main';
  try {
    const payload = {
      ownerName: settings.ownerName.trim().slice(0, 100) || 'Ambuj Srivastava',
      profession: settings.profession.trim().slice(0, 140) || 'Graphic Designer & Video Editor',
      heroHeading: settings.heroHeading.trim().slice(0, 180) || "Hi, I'm Ambuj Srivastava.",
      heroSubtitle:
        settings.heroSubtitle.trim().slice(0, 280) ||
        'Graphic Designer & Video Editor crafting impactful visual experiences.',
      shortIntro: settings.shortIntro.trim().slice(0, 800),
      aboutBio: settings.aboutBio.trim().slice(0, 4000),
      profileImageUrl: settings.profileImageUrl.trim().slice(0, 1200),
      profileDriveFileId: settings.profileDriveFileId.trim().slice(0, 200),
      location: settings.location.trim().slice(0, 140),
      availabilityNote: settings.availabilityNote.trim().slice(0, 180),
      skills: settings.skills.map((s) => s.trim().slice(0, 120)).filter(Boolean).slice(0, 30),
      software: settings.software.map((s) => s.trim().slice(0, 120)).filter(Boolean).slice(0, 30),
      services: settings.services.slice(0, 12),
      experience: settings.experience.slice(0, 20),
      education: settings.education.slice(0, 15),
      achievements: settings.achievements.slice(0, 20),
      categories: settings.categories
        .map((c) => c.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 30),
      socialLinks: {
        whatsapp: (settings.socialLinks.whatsapp || '').trim().slice(0, 300),
        email: (settings.socialLinks.email || '').trim().slice(0, 300),
        instagram: (settings.socialLinks.instagram || '').trim().slice(0, 300),
        youtube: (settings.socialLinks.youtube || '').trim().slice(0, 300),
        linkedin: (settings.socialLinks.linkedin || '').trim().slice(0, 300),
      },
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'site_settings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAdminDriveConfig(config: AdminDriveConfig): Promise<void> {
  const path = 'admin_config/drive';
  try {
    await setDoc(doc(db, 'admin_config', 'drive'), {
      rootFolderId: config.rootFolderId.trim().slice(0, 200),
      rootFolderName: config.rootFolderName.trim().slice(0, 200),
      subfolders: config.subfolders || {},
      connectedEmail: config.connectedEmail.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProject(
  draft: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const projectId = existingId && /^[a-zA-Z0-9_-]{1,128}$/.test(existingId)
    ? existingId
    : generateDocId('proj');
  const path = `projects/${projectId}`;

  const sanitizedBase = {
    title: draft.title.trim().slice(0, 160),
    slug: slugifyTitle(draft.slug || draft.title),
    description: draft.description.trim().slice(0, 4000),
    category: draft.category.trim().slice(0, 80),
    tags: draft.tags.map((t) => t.trim().slice(0, 80)).filter(Boolean).slice(0, 15),
    mediaType: draft.mediaType === 'video' ? 'video' : 'image',
    coverImageUrl: draft.coverImageUrl.trim().slice(0, 1200),
    coverDriveFileId: draft.coverDriveFileId.trim().slice(0, 200),
    mediaUrl: draft.mediaUrl.trim().slice(0, 1200),
    mediaDriveFileId: draft.mediaDriveFileId.trim().slice(0, 200),
    gallery: (draft.gallery || []).slice(0, 20),
    aspectRatio: draft.aspectRatio || '4:3',
    clientOrContext: draft.clientOrContext.trim().slice(0, 160),
    year: draft.year.trim().slice(0, 20),
    toolsUsed: draft.toolsUsed.map((t) => t.trim().slice(0, 80)).filter(Boolean).slice(0, 15),
    featured: Boolean(draft.featured),
    published: Boolean(draft.published),
    order: Math.max(0, Math.min(10000, Math.round(draft.order || 0))),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'projects', projectId), {
        ...sanitizedBase,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'projects', projectId), {
        ...sanitizedBase,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return projectId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProjectById(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function persistProjectOrder(projects: Project[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    projects.forEach((proj, idx) => {
      batch.update(doc(db, 'projects', proj.id), {
        order: idx,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'projects');
  }
}

export async function importStarterProjectsToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    STARTER_PROJECTS.forEach((proj, idx) => {
      const ref = doc(db, 'projects', proj.id);
      batch.set(ref, {
        title: proj.title,
        slug: proj.slug,
        description: proj.description,
        category: proj.category,
        tags: proj.tags,
        mediaType: proj.mediaType,
        coverImageUrl: proj.coverImageUrl,
        coverDriveFileId: proj.coverDriveFileId,
        mediaUrl: proj.mediaUrl,
        mediaDriveFileId: proj.mediaDriveFileId,
        gallery: proj.gallery,
        aspectRatio: proj.aspectRatio,
        clientOrContext: proj.clientOrContext,
        year: proj.year,
        toolsUsed: proj.toolsUsed,
        featured: proj.featured,
        published: proj.published,
        order: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'projects');
  }
}

export async function submitContactInquiry(
  form: Pick<Inquiry, 'senderName' | 'senderEmail' | 'projectType' | 'budgetOrTimeline' | 'message'>
): Promise<string> {
  const id = generateDocId('inq');
  const path = `inquiries/${id}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      senderName: form.senderName.trim().slice(0, 120),
      senderEmail: form.senderEmail.trim().slice(0, 200),
      projectType: form.projectType.trim().slice(0, 100),
      budgetOrTimeline: form.budgetOrTimeline.trim().slice(0, 140),
      message: form.message.trim().slice(0, 3000),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInquiryStatus(inquiryId: string, status: InquiryStatus): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryById(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
