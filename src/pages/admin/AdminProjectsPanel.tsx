import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  HardDrive,
  Plus,
  Replace,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AdminDriveConfig,
  AspectRatio,
  DriveFileItem,
  MediaType,
  Project,
  SiteSettings,
} from '../../types';
import {
  deleteProjectById,
  importStarterProjectsToFirestore,
  persistProjectOrder,
  saveProject,
} from '../../services/portfolioStore';
import {
  replaceDriveFileWithProgress,
  setDriveFileVisibility,
  uploadDriveFileWithProgress,
} from '../../services/driveApi';
import {
  classifyDriveMimeType,
  extractProjectDriveFileIds,
  mapCategoryToDriveSubfolder,
} from '../../utils/driveLogic';
import {
  reorderProjects,
  resolveDriveImageUrl,
  slugifyTitle,
  validateProjectDraft,
} from '../../utils/portfolioLogic';
import { MediaFrame } from '../../components/MediaFrame';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ProjectDetailPage } from '../ProjectDetailPage';
import { AdminDrivePanel } from './AdminDrivePanel';

interface AdminProjectsPanelProps {
  projects: Project[];
  settings: SiteSettings;
  driveToken: string | null;
  driveEmail: string | null;
  driveConfig: AdminDriveConfig | null;
  connectingDrive: boolean;
  onConnectDrive: () => Promise<void>;
  onDisconnectDrive: () => Promise<void>;
  prefilledDriveFile?: DriveFileItem | null;
  onClearPrefilledDriveFile?: () => void;
}

const EMPTY_DRAFT = (category: string, order: number): Omit<Project, 'id' | 'createdAt' | 'updatedAt'> => ({
  title: '',
  slug: '',
  description: '',
  category,
  tags: [],
  mediaType: 'image',
  coverImageUrl: '',
  coverDriveFileId: '',
  mediaUrl: '',
  mediaDriveFileId: '',
  gallery: [],
  aspectRatio: '4:3',
  clientOrContext: '',
  year: String(new Date().getFullYear()),
  toolsUsed: [],
  featured: false,
  published: false,
  order,
});

export function AdminProjectsPanel({
  projects,
  settings,
  driveToken,
  driveEmail,
  driveConfig,
  connectingDrive,
  onConnectDrive,
  onDisconnectDrive,
  prefilledDriveFile,
  onClearPrefilledDriveFile,
}: AdminProjectsPanelProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<Omit<Project, 'id' | 'createdAt' | 'updatedAt'>>(() =>
    EMPTY_DRAFT(settings.categories[0] || 'Graphic Design', projects.length)
  );
  const [tagsInput, setTagsInput] = useState('');
  const [toolsInput, setToolsInput] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [drivePickerTarget, setDrivePickerTarget] = useState<'cover' | 'media' | 'gallery' | null>(
    null
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pendingReplaceMedia, setPendingReplaceMedia] = useState<{
    target: 'cover' | 'media';
    fileId: string;
    newFile: File;
  } | null>(null);
  const [replacing, setReplacing] = useState(false);

  const coverUploadRef = useRef<HTMLInputElement | null>(null);
  const mainMediaUploadRef = useRef<HTMLInputElement | null>(null);
  const replaceCoverRef = useRef<HTMLInputElement | null>(null);
  const replaceMainRef = useRef<HTMLInputElement | null>(null);

  // If user clicked "New Project" on a Drive file in Media Library, open editor prefilled
  useEffect(() => {
    if (prefilledDriveFile) {
      const mType = classifyDriveMimeType(prefilledDriveFile.mimeType);
      const imgUrl = resolveDriveImageUrl(prefilledDriveFile.id);
      setEditingId(null);
      setDraft({
        ...EMPTY_DRAFT(
          mType === 'video' ? 'Video Editing' : settings.categories[0] || 'Graphic Design',
          projects.length
        ),
        title: prefilledDriveFile.name.replace(/\.[^/.]+$/, ''),
        mediaType: mType,
        coverDriveFileId: mType === 'image' ? prefilledDriveFile.id : '',
        coverImageUrl: mType === 'image' ? imgUrl : '',
        mediaDriveFileId: prefilledDriveFile.id,
        mediaUrl: imgUrl,
        aspectRatio: mType === 'video' ? '16:9' : '4:3',
      });
      setTagsInput('');
      setToolsInput('');
      setValidationErrors({});
      setEditorOpen(true);
      onClearPrefilledDriveFile?.();
    }
  }, [prefilledDriveFile, settings.categories, projects.length, onClearPrefilledDriveFile]);

  const visibleProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter === 'published' && !p.published) return false;
      if (statusFilter === 'draft' && p.published) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.join(' ').toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  const openNewEditor = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT(settings.categories[0] || 'Graphic Design', projects.length));
    setTagsInput('');
    setToolsInput('');
    setValidationErrors({});
    setErrorMsg('');
    setEditorOpen(true);
  };

  const openEditEditor = (project: Project) => {
    setEditingId(project.id);
    setDraft({
      title: project.title,
      slug: project.slug,
      description: project.description,
      category: project.category,
      tags: project.tags,
      mediaType: project.mediaType,
      coverImageUrl: project.coverImageUrl,
      coverDriveFileId: project.coverDriveFileId,
      mediaUrl: project.mediaUrl,
      mediaDriveFileId: project.mediaDriveFileId,
      gallery: project.gallery || [],
      aspectRatio: project.aspectRatio,
      clientOrContext: project.clientOrContext,
      year: project.year,
      toolsUsed: project.toolsUsed,
      featured: project.featured,
      published: project.published,
      order: project.order,
    });
    setTagsInput(project.tags.join(', '));
    setToolsInput(project.toolsUsed.join(', '));
    setValidationErrors({});
    setErrorMsg('');
    setEditorOpen(true);
  };

  const syncDrivePermissionsForProject = async (
    targetProject: {
      coverDriveFileId?: string;
      mediaDriveFileId?: string;
      gallery?: { driveFileId?: string }[];
    },
    isPublic: boolean
  ) => {
    if (!driveToken) return;
    const fileIds = extractProjectDriveFileIds(targetProject);
    for (const fileId of fileIds) {
      await setDriveFileVisibility(driveToken, fileId, isPublic);
    }
  };

  const handleSaveProject = async (publishOverride?: boolean) => {
    setErrorMsg('');
    setFeedback('');

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);
    const parsedTools = toolsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);

    const finalPublished = publishOverride !== undefined ? publishOverride : draft.published;
    const candidate = {
      ...draft,
      slug: slugifyTitle(draft.slug || draft.title),
      tags: parsedTags,
      toolsUsed: parsedTools,
      published: finalPublished,
      coverImageUrl: draft.coverImageUrl || draft.mediaUrl,
      mediaUrl: draft.mediaUrl || draft.coverImageUrl,
      coverDriveFileId: draft.coverDriveFileId || (draft.mediaType === 'image' ? draft.mediaDriveFileId : ''),
    };

    const validation = validateProjectDraft(candidate);
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      return;
    }

    setValidationErrors({});
    setSaving(true);
    try {
      const linkedDriveIds = extractProjectDriveFileIds(candidate);
      if (linkedDriveIds.length > 0 && driveToken) {
        await syncDrivePermissionsForProject(candidate, finalPublished);
      }

      await saveProject(candidate, editingId || undefined);
      setFeedback(
        finalPublished
          ? `Project "${candidate.title}" published live to your public portfolio.`
          : `Project "${candidate.title}" saved as private draft.`
      );
      setEditorOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDirectUploadToDrive = async (
    file: File | undefined,
    target: 'cover' | 'media'
  ) => {
    if (!file) return;
    if (!driveToken) {
      setErrorMsg('Please connect Google Drive first to upload new images or videos.');
      return;
    }
    setErrorMsg('');
    setUploadPct(0);
    try {
      const subfolderName = mapCategoryToDriveSubfolder(draft.category);
      const folderId =
        driveConfig?.subfolders?.[subfolderName] || driveConfig?.rootFolderId || '';
      const uploaded = await uploadDriveFileWithProgress(driveToken, file, folderId, setUploadPct);
      const isVideo = classifyDriveMimeType(uploaded.mimeType) === 'video';
      const driveUrl = resolveDriveImageUrl(uploaded.id);

      setDraft((prev) => {
        if (target === 'cover') {
          return {
            ...prev,
            coverDriveFileId: uploaded.id,
            coverImageUrl: driveUrl,
            mediaDriveFileId: prev.mediaDriveFileId || uploaded.id,
            mediaUrl: prev.mediaUrl || driveUrl,
          };
        }
        return {
          ...prev,
          mediaType: isVideo ? 'video' : 'image',
          mediaDriveFileId: uploaded.id,
          mediaUrl: driveUrl,
          coverDriveFileId: prev.coverDriveFileId || (!isVideo ? uploaded.id : prev.coverDriveFileId),
          coverImageUrl: prev.coverImageUrl || (!isVideo ? driveUrl : prev.coverImageUrl),
        };
      });
      setFeedback(`Uploaded "${uploaded.name}" to Google Drive (${subfolderName}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload to Google Drive failed.');
    } finally {
      setUploadPct(null);
    }
  };

  const handleConfirmReplaceLinkedMedia = async () => {
    if (!driveToken || !pendingReplaceMedia) return;
    setReplacing(true);
    setErrorMsg('');
    try {
      const updated = await replaceDriveFileWithProgress(
        driveToken,
        pendingReplaceMedia.fileId,
        pendingReplaceMedia.newFile,
        setUploadPct
      );
      setFeedback(
        `Replaced Google Drive media "${updated.name}" in-place. Live portfolio reflects the new asset immediately.`
      );
      setPendingReplaceMedia(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to replace Drive media.');
    } finally {
      setReplacing(false);
      setUploadPct(null);
    }
  };

  const handleTogglePublish = async (project: Project) => {
    setErrorMsg('');
    const nextPublished = !project.published;
    try {
      const ids = extractProjectDriveFileIds(project);
      if (ids.length > 0 && !driveToken) {
        setErrorMsg(
          'Connect Google Drive first so file sharing permissions can automatically switch between Public and Private.'
        );
        return;
      }
      if (ids.length > 0 && driveToken) {
        await syncDrivePermissionsForProject(project, nextPublished);
      }
      await saveProject({ ...project, published: nextPublished }, project.id);
      setFeedback(
        nextPublished
          ? `Published "${project.title}" and granted public Drive viewing access.`
          : `Unpublished "${project.title}" and switched linked Drive media back to Private.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update publish status.');
    }
  };

  const handleToggleFeatured = async (project: Project) => {
    try {
      await saveProject({ ...project, featured: !project.featured }, project.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update featured state.');
    }
  };

  const handleReorder = async (projectId: string, direction: 'up' | 'down') => {
    const nextOrdered = reorderProjects(projects, projectId, direction);
    try {
      await persistProjectOrder(nextOrdered);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reorder projects.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProjectById(deleteTarget.id);
      setFeedback(`Deleted project "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete project.');
    } finally {
      setDeleting(false);
    }
  };

  const handleImportStarter = async () => {
    setErrorMsg('');
    try {
      await importStarterProjectsToFirestore();
      setFeedback(
        'Imported starter showcase projects into Firestore. You can edit, replace media, reorder, or delete any of them.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not import starter projects.');
    }
  };

  const handlePickFromDrive = (file: DriveFileItem) => {
    const isVideo = classifyDriveMimeType(file.mimeType) === 'video';
    const url = resolveDriveImageUrl(file.id);
    if (drivePickerTarget === 'cover') {
      setDraft((prev) => ({
        ...prev,
        coverDriveFileId: file.id,
        coverImageUrl: url,
        mediaDriveFileId: prev.mediaDriveFileId || file.id,
        mediaUrl: prev.mediaUrl || url,
      }));
    } else if (drivePickerTarget === 'media') {
      setDraft((prev) => ({
        ...prev,
        mediaType: isVideo ? 'video' : 'image',
        mediaDriveFileId: file.id,
        mediaUrl: url,
        coverDriveFileId: prev.coverDriveFileId || (!isVideo ? file.id : prev.coverDriveFileId),
        coverImageUrl: prev.coverImageUrl || (!isVideo ? url : prev.coverImageUrl),
      }));
    } else if (drivePickerTarget === 'gallery') {
      setDraft((prev) => ({
        ...prev,
        gallery: [
          ...(prev.gallery || []),
          {
            url,
            driveFileId: file.id,
            mediaType: (isVideo ? 'video' : 'image') as MediaType,
            caption: file.name.replace(/\.[^/.]+$/, ''),
          },
        ].slice(0, 20),
      }));
    }
    setDrivePickerTarget(null);
  };

  const previewProjectObj: Project = {
    ...draft,
    id: editingId || 'preview-draft',
    slug: slugifyTitle(draft.slug || draft.title || 'preview'),
    tags: tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    toolsUsed: toolsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Portfolio Projects</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Create, reorder, preview, publish/unpublish, and swap Drive media live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {projects.length === 0 && (
            <button
              type="button"
              onClick={() => void handleImportStarter()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-white/5 transition-colors"
            >
              <Sparkles className="h-4 w-4 text-[#A78BFA]" />
              <span>Import Starter Showcase</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNewEditor}
            className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#7C3AED] transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {errorMsg}
        </p>
      )}

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="admin-project-search" className="sr-only">
            Search admin projects
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            id="admin-project-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by title, category, or tag…"
            className="w-full rounded-xl border border-white/10 bg-[#13131A] py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'published', 'draft'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-white text-[#0B0B0F]'
                  : 'border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Projects List */}
      {visibleProjects.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-12 text-center space-y-3">
          <p className="text-sm text-zinc-400">
            {projects.length === 0
              ? 'No projects stored in Firestore yet. Click "New Project" to create your first portfolio item, or import the starter showcase to customize it.'
              : 'No projects match your current filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleProjects.map((project, idx) => (
            <div
              key={project.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-16 w-24 shrink-0 rounded-lg overflow-hidden border border-white/10">
                  <MediaFrame
                    url={project.coverImageUrl || project.mediaUrl}
                    driveFileId={project.coverDriveFileId || project.mediaDriveFileId}
                    mediaType={project.mediaType}
                    alt={project.title}
                    privateAccessToken={driveToken}
                    showVideoIndicator={false}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className={project.published ? 'text-emerald-400' : 'text-amber-400'}>
                      {project.published ? 'Published' : 'Private Draft'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{project.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">#{project.order + 1}</span>
                    {project.featured && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#A78BFA]">Featured</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-white truncate">
                    {project.title}
                  </h3>
                  <p className="text-xs text-zinc-500 truncate mt-0.5">
                    {project.mediaDriveFileId
                      ? `Drive ID: ${project.mediaDriveFileId}`
                      : 'Local/External asset'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleReorder(project.id, 'up')}
                  disabled={idx === 0}
                  aria-label={`Move ${project.title} up`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:bg-white/5 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleReorder(project.id, 'down')}
                  disabled={idx === visibleProjects.length - 1}
                  aria-label={`Move ${project.title} down`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:bg-white/5 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleFeatured(project)}
                  aria-label={project.featured ? `Unfeature ${project.title}` : `Feature ${project.title}`}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                    project.featured
                      ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#A78BFA]'
                      : 'border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Star className={`h-4 w-4 ${project.featured ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleTogglePublish(project)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/5"
                >
                  {project.published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                      <span>Unpublish</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Publish</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditEditor(project)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(project)}
                  aria-label={`Delete ${project.title}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Editor Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Project' : 'Create Project'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-white/12 bg-[#13131A] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h3 className="font-display text-xl font-semibold text-white">
                {editingId ? 'Edit Project' : 'Create New Project'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close project editor"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {uploadPct !== null && (
                <div className="rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 p-3 space-y-1.5">
                  <div className="flex justify-between text-xs text-zinc-200">
                    <span>Uploading media to Google Drive…</span>
                    <span className="font-mono tabular-nums">{uploadPct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#8B5CF6] transition-all"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="proj-title" className="block text-xs font-medium text-zinc-300">
                    Project Title
                  </label>
                  <input
                    id="proj-title"
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        title: e.target.value,
                        slug: editingId ? prev.slug : slugifyTitle(e.target.value),
                      }))
                    }
                    placeholder="e.g. Minimalist Tech Channel Rebrand"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  />
                  {validationErrors.title && (
                    <p className="mt-1 text-xs text-red-400">{validationErrors.title}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="proj-category" className="block text-xs font-medium text-zinc-300">
                    Category
                  </label>
                  <select
                    id="proj-category"
                    value={draft.category}
                    onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  >
                    {settings.categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="proj-media-type" className="block text-xs font-medium text-zinc-300">
                    Media Type
                  </label>
                  <select
                    id="proj-media-type"
                    value={draft.mediaType}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, mediaType: e.target.value as MediaType }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-aspect" className="block text-xs font-medium text-zinc-300">
                    Frame Aspect Ratio
                  </label>
                  <select
                    id="proj-aspect"
                    value={draft.aspectRatio}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, aspectRatio: e.target.value as AspectRatio }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  >
                    <option value="16:9">16:9 (Widescreen / Thumbnail)</option>
                    <option value="4:3">4:3 (Editorial Landscape)</option>
                    <option value="3:4">3:4 (Poster / Portrait)</option>
                    <option value="9:16">9:16 (Reels / Shorts)</option>
                    <option value="1:1">1:1 (Square / Logo)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-year" className="block text-xs font-medium text-zinc-300">
                    Year
                  </label>
                  <input
                    id="proj-year"
                    type="text"
                    value={draft.year}
                    onChange={(e) => setDraft((prev) => ({ ...prev, year: e.target.value }))}
                    placeholder="2026"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="proj-client" className="block text-xs font-medium text-zinc-300">
                    Client / Context
                  </label>
                  <input
                    id="proj-client"
                    type="text"
                    value={draft.clientOrContext}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, clientOrContext: e.target.value }))
                    }
                    placeholder="Client or Personal"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="proj-desc" className="block text-xs font-medium text-zinc-300">
                  Project Description
                </label>
                <textarea
                  id="proj-desc"
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe the creative direction, visual challenge, editing pacing, or outcome…"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="proj-tags" className="block text-xs font-medium text-zinc-300">
                    Tags (comma separated)
                  </label>
                  <input
                    id="proj-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Branding, Minimalist, Typography"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="proj-tools" className="block text-xs font-medium text-zinc-300">
                    Software / Tools Used (comma separated)
                  </label>
                  <input
                    id="proj-tools"
                    type="text"
                    value={toolsInput}
                    onChange={(e) => setToolsInput(e.target.value)}
                    placeholder="Premiere Pro, Photoshop, After Effects"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>
              </div>

              {/* Cover & Main Media Section (Google Drive Integrated) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-white/[0.08] pt-5">
                {/* Cover Image */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0F] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-white">Cover Image</p>
                    {draft.coverDriveFileId && (
                      <span className="font-mono text-[11px] text-[#A78BFA] truncate max-w-[160px]">
                        Drive: {draft.coverDriveFileId}
                      </span>
                    )}
                  </div>
                  <div className="h-36 rounded-lg overflow-hidden border border-white/10">
                    <MediaFrame
                      url={draft.coverImageUrl}
                      driveFileId={draft.coverDriveFileId}
                      mediaType="image"
                      alt="Project cover preview"
                      privateAccessToken={driveToken}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover"
                    />
                  </div>
                  <input
                    ref={coverUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      void handleDirectUploadToDrive(e.target.files?.[0], 'cover');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <input
                    ref={replaceCoverRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f && draft.coverDriveFileId) {
                        setPendingReplaceMedia({
                          target: 'cover',
                          fileId: draft.coverDriveFileId,
                          newFile: f,
                        });
                      }
                    }}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => coverUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7C3AED]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload to Drive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrivePickerTarget('cover')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
                    >
                      <HardDrive className="h-3.5 w-3.5" />
                      <span>Browse Drive</span>
                    </button>
                    {draft.coverDriveFileId && (
                      <button
                        type="button"
                        onClick={() => replaceCoverRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/5"
                      >
                        <Replace className="h-3.5 w-3.5" />
                        <span>Replace File</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Primary Media (Image or Video) */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0F] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-white">
                      Primary {draft.mediaType === 'video' ? 'Video' : 'Artwork'}
                    </p>
                    {draft.mediaDriveFileId && (
                      <span className="font-mono text-[11px] text-[#60A5FA] truncate max-w-[160px]">
                        Drive: {draft.mediaDriveFileId}
                      </span>
                    )}
                  </div>
                  <div className="h-36 rounded-lg overflow-hidden border border-white/10">
                    <MediaFrame
                      url={draft.mediaUrl}
                      driveFileId={draft.mediaDriveFileId}
                      mediaType={draft.mediaType}
                      alt="Primary project media preview"
                      privateAccessToken={driveToken}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover"
                    />
                  </div>
                  <input
                    ref={mainMediaUploadRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => {
                      void handleDirectUploadToDrive(e.target.files?.[0], 'media');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <input
                    ref={replaceMainRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f && draft.mediaDriveFileId) {
                        setPendingReplaceMedia({
                          target: 'media',
                          fileId: draft.mediaDriveFileId,
                          newFile: f,
                        });
                      }
                    }}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => mainMediaUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2563EB]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Image / Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrivePickerTarget('media')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
                    >
                      <HardDrive className="h-3.5 w-3.5" />
                      <span>Browse Drive</span>
                    </button>
                    {draft.mediaDriveFileId && (
                      <button
                        type="button"
                        onClick={() => replaceMainRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/5"
                      >
                        <Replace className="h-3.5 w-3.5" />
                        <span>Replace File</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {validationErrors.media && (
                <p className="text-xs text-red-400">{validationErrors.media}</p>
              )}

              {/* Additional Gallery Items */}
              <div className="space-y-3 border-t border-white/[0.08] pt-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">
                    Additional Gallery Media ({draft.gallery.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => setDrivePickerTarget('gallery')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add from Drive</span>
                  </button>
                </div>
                {draft.gallery.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {draft.gallery.map((g, idx) => (
                      <div
                        key={`${g.driveFileId || g.url}-${idx}`}
                        className="relative rounded-lg border border-white/10 overflow-hidden bg-[#0B0B0F]"
                      >
                        <MediaFrame
                          url={g.url}
                          driveFileId={g.driveFileId}
                          mediaType={g.mediaType}
                          alt={g.caption || `Frame ${idx + 1}`}
                          privateAccessToken={driveToken}
                          className="aspect-video w-full"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              gallery: prev.gallery.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Remove gallery frame ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 rounded bg-black/75 p-1 text-zinc-300 hover:text-red-400"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Switches */}
              <div className="flex flex-wrap items-center gap-6 border-t border-white/[0.08] pt-5">
                <label className="inline-flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) => setDraft((prev) => ({ ...prev, featured: e.target.checked }))}
                    className="h-4 w-4 rounded accent-[#8B5CF6]"
                  />
                  <span>Feature on Homepage</span>
                </label>

                <label className="inline-flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.published}
                    onChange={(e) => setDraft((prev) => ({ ...prev, published: e.target.checked }))}
                    className="h-4 w-4 rounded accent-[#8B5CF6]"
                  />
                  <span>Publish Publicly (grants public Drive read access)</span>
                </label>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0F0F15] px-6 py-4">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/5"
              >
                <Eye className="h-4 w-4" />
                <span>Preview Before Publishing</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleSaveProject(false)}
                  disabled={saving}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-white/5 disabled:opacity-50"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveProject(true)}
                  disabled={saving}
                  className="rounded-lg bg-[#8B5CF6] px-5 py-2 text-xs font-semibold text-white hover:bg-[#7C3AED] disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save & Publish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drive Media Picker Modal inside Project Editor */}
      {drivePickerTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pick media from Google Drive"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-white/12 bg-[#0B0B0F] overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-white">
                Select Media from Google Drive
              </h3>
              <button
                type="button"
                onClick={() => setDrivePickerTarget(null)}
                aria-label="Close Drive picker"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <AdminDrivePanel
                driveToken={driveToken}
                driveEmail={driveEmail}
                driveConfig={driveConfig}
                connectingDrive={connectingDrive}
                onConnectDrive={onConnectDrive}
                onDisconnectDrive={onDisconnectDrive}
                pickerMode
                onPickFile={handlePickFromDrive}
              />
            </div>
          </div>
        </div>
      )}

      {/* Preview Before Publishing Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Project live preview"
          className="fixed inset-0 z-[60] flex flex-col bg-[#0B0B0F]"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-[#13131A] px-6 py-3.5">
            <p className="text-xs font-medium text-[#A78BFA]">
              Live Preview Mode — Review your layout before publishing
            </p>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              Close Preview
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ProjectDetailPage
              project={previewProjectObj}
              allProjects={projects}
              onNavigate={() => {}}
              onOpenProject={() => {}}
              onOpenLightboxItems={() => {}}
              privateAccessToken={driveToken}
              isPreviewModal
            />
          </div>
        </div>
      )}

      {/* Confirm Delete Project Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title || 'project'}"?`}
        description="This removes the project from your Firestore database and public portfolio. Original files in Google Drive are preserved unless deleted separately from the Media Library."
        confirmLabel="Delete Project"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm Replace Linked Drive File */}
      <ConfirmModal
        open={Boolean(pendingReplaceMedia)}
        title="Overwrite existing Google Drive file?"
        description={
          pendingReplaceMedia
            ? `This replaces the existing Google Drive file (${pendingReplaceMedia.fileId}) with "${pendingReplaceMedia.newFile.name}". The project automatically displays the updated file without changing its ID.`
            : ''
        }
        confirmLabel="Replace Media"
        busy={replacing}
        onConfirm={() => void handleConfirmReplaceLinkedMedia()}
        onCancel={() => setPendingReplaceMedia(null)}
      />
    </div>
  );
}
