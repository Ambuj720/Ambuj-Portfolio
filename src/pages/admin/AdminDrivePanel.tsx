import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FolderPlus,
  HardDrive,
  RefreshCw,
  Search,
  Square,
  Trash2,
  Upload,
  Unplug,
  FolderOpen,
  Replace,
  UserCircle,
  PlusCircle,
} from 'lucide-react';
import { AdminDriveConfig, DriveFileItem, DriveFolderItem } from '../../types';
import { DRIVE_SUBFOLDER_NAMES } from '../../data/defaults';
import {
  deleteDriveFile,
  listDriveFiles,
  listDriveFolders,
  replaceDriveFileWithProgress,
  setDriveFileVisibility,
  setupPortfolioDriveFolders,
  uploadDriveFileWithProgress,
} from '../../services/driveApi';
import { saveAdminDriveConfig } from '../../services/portfolioStore';
import { classifyDriveMimeType, filterDriveFiles, formatFileSize } from '../../utils/driveLogic';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { MediaFrame } from '../../components/MediaFrame';
import { ConfirmModal } from '../../components/ConfirmModal';

interface UploadProgressItem {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

interface AdminDrivePanelProps {
  driveToken: string | null;
  driveEmail: string | null;
  driveConfig: AdminDriveConfig | null;
  connectingDrive: boolean;
  onConnectDrive: () => Promise<void>;
  onDisconnectDrive: () => Promise<void>;
  onUseFileForNewProject?: (file: DriveFileItem) => void;
  onSetProfileImage?: (file: DriveFileItem) => Promise<void>;
  pickerMode?: boolean;
  onPickFile?: (file: DriveFileItem) => void;
}

export function AdminDrivePanel({
  driveToken,
  driveEmail,
  driveConfig,
  connectingDrive,
  onConnectDrive,
  onDisconnectDrive,
  onUseFileForNewProject,
  onSetProfileImage,
  pickerMode = false,
  onPickFile,
}: AdminDrivePanelProps) {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [folders, setFolders] = useState<DriveFolderItem[]>([]);
  const [selectedFolderKey, setSelectedFolderKey] = useState<string>('ALL');
  const [uploadTargetFolderKey, setUploadTargetFolderKey] = useState<string>('Graphic Design');
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [settingUpFolders, setSettingUpFolders] = useState(false);
  const [showFolderPicker, setShowFolderPicker] = useState(false);
  const [uploads, setUploads] = useState<UploadProgressItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Confirm modal states for destructive Drive mutations (Delete & Replace)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [pendingReplace, setPendingReplace] = useState<{
    targetFile: DriveFileItem;
    newFile: File;
  } | null>(null);
  const [replacingBusy, setReplacingBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetRef = useRef<DriveFileItem | null>(null);

  const activeFolderId = useMemo(() => {
    if (selectedFolderKey === 'ALL') return '';
    if (selectedFolderKey === 'ROOT') return driveConfig?.rootFolderId || '';
    return driveConfig?.subfolders?.[selectedFolderKey] || '';
  }, [selectedFolderKey, driveConfig]);

  const loadFiles = async () => {
    if (!driveToken) return;
    setLoadingFiles(true);
    setErrorMessage('');
    try {
      const list = await listDriveFiles(driveToken, {
        folderId: activeFolderId || undefined,
        type: mediaFilter,
      });
      setFiles(list);
      setSelectedIds([]);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load Google Drive files.');
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (driveToken) {
      void loadFiles();
    } else {
      setFiles([]);
    }
  }, [driveToken, activeFolderId, mediaFilter]);

  const filteredFiles = useMemo(
    () => filterDriveFiles(files, { search: searchQuery, mediaType: mediaFilter }),
    [files, searchQuery, mediaFilter]
  );

  const handleSetupFolders = async (rootFolderId?: string) => {
    if (!driveToken) return;
    setSettingUpFolders(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = await setupPortfolioDriveFolders(driveToken, {
        rootFolderId,
        rootFolderName: 'Ambuj Srivastava Portfolio',
      });
      await saveAdminDriveConfig({
        rootFolderId: result.rootFolderId,
        rootFolderName: result.rootFolderName,
        subfolders: result.subfolders,
        connectedEmail: driveEmail || '',
      });
      setShowFolderPicker(false);
      setStatusMessage(
        `Portfolio folder "${result.rootFolderName}" and all 9 subfolders are ready in Google Drive.`
      );
      await loadFiles();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to initialize portfolio folders.');
    } finally {
      setSettingUpFolders(false);
    }
  };

  const handleOpenFolderSelector = async () => {
    if (!driveToken) return;
    setShowFolderPicker((prev) => !prev);
    if (folders.length === 0) {
      try {
        const list = await listDriveFolders(driveToken);
        setFolders(list);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not fetch Drive folders.');
      }
    }
  };

  const handleMultiUpload = async (fileList: FileList | null) => {
    if (!driveToken || !fileList || fileList.length === 0) return;
    setErrorMessage('');
    setStatusMessage('');

    const targetFolderId =
      driveConfig?.subfolders?.[uploadTargetFolderKey] || driveConfig?.rootFolderId || '';

    const batch = Array.from(fileList);
    const initialProgress: UploadProgressItem[] = batch.map((f, idx) => ({
      id: `${Date.now()}-${idx}`,
      name: f.name,
      progress: 0,
      status: 'uploading',
    }));
    setUploads((prev) => [...initialProgress, ...prev]);

    for (let i = 0; i < batch.length; i++) {
      const file = batch[i];
      const trackerId = initialProgress[i].id;
      try {
        await uploadDriveFileWithProgress(driveToken, file, targetFolderId, (pct) => {
          setUploads((prev) =>
            prev.map((item) => (item.id === trackerId ? { ...item, progress: pct } : item))
          );
        });
        setUploads((prev) =>
          prev.map((item) =>
            item.id === trackerId ? { ...item, progress: 100, status: 'done' } : item
          )
        );
      } catch (err) {
        setUploads((prev) =>
          prev.map((item) =>
            item.id === trackerId
              ? {
                  ...item,
                  status: 'error',
                  error: err instanceof Error ? err.message : 'Upload failed',
                }
              : item
          )
        );
      }
    }

    setStatusMessage(
      `Uploaded ${batch.length} file${batch.length > 1 ? 's' : ''} to Google Drive (kept private until published).`
    );
    await loadFiles();
  };

  const toggleSelect = (fileId: string) => {
    setSelectedIds((prev) =>
      prev.includes(fileId) ? prev.filter((id) => id !== fileId) : [...prev, fileId]
    );
  };

  const handleConfirmDeleteSelected = async () => {
    if (!driveToken || selectedIds.length === 0) return;
    setDeletingBusy(true);
    setErrorMessage('');
    try {
      for (const fileId of selectedIds) {
        await deleteDriveFile(driveToken, fileId);
      }
      setStatusMessage(`Deleted ${selectedIds.length} file(s) from Google Drive.`);
      setConfirmDeleteOpen(false);
      setSelectedIds([]);
      await loadFiles();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete Drive file(s).');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleTriggerReplace = (file: DriveFileItem) => {
    replaceTargetRef.current = file;
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFile = e.target.files?.[0];
    const targetFile = replaceTargetRef.current;
    e.target.value = '';
    if (newFile && targetFile) {
      setPendingReplace({ targetFile, newFile });
    }
  };

  const handleConfirmReplace = async () => {
    if (!driveToken || !pendingReplace) return;
    setReplacingBusy(true);
    setErrorMessage('');
    try {
      const trackerId = `replace-${Date.now()}`;
      setUploads((prev) => [
        {
          id: trackerId,
          name: `Replacing ${pendingReplace.targetFile.name}`,
          progress: 0,
          status: 'uploading',
        },
        ...prev,
      ]);

      await replaceDriveFileWithProgress(
        driveToken,
        pendingReplace.targetFile.id,
        pendingReplace.newFile,
        (pct) => {
          setUploads((prev) =>
            prev.map((u) => (u.id === trackerId ? { ...u, progress: pct } : u))
          );
        }
      );

      setUploads((prev) =>
        prev.map((u) => (u.id === trackerId ? { ...u, progress: 100, status: 'done' } : u))
      );
      setStatusMessage(
        `Replaced "${pendingReplace.targetFile.name}" while preserving its Drive file ID. Linked portfolio items now show the updated media.`
      );
      setPendingReplace(null);
      await loadFiles();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to replace Drive file.');
    } finally {
      setReplacingBusy(false);
    }
  };

  const handleProfilePhotoClick = async (file: DriveFileItem) => {
    if (!driveToken || !onSetProfileImage) return;
    try {
      await setDriveFileVisibility(driveToken, file.id, true);
      await onSetProfileImage(file);
      setStatusMessage(`Updated profile photograph to "${file.name}" and enabled public viewing.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not update profile photo.');
    }
  };

  const selectedFileNames = files
    .filter((f) => selectedIds.includes(f.id))
    .map((f) => f.name);

  if (!driveToken) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#60A5FA]">
            <HardDrive className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-white">
              Connect Google Drive Storage
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400 max-w-2xl">
              Connect your personal Google Drive account to organize your{' '}
              <span className="text-zinc-200">Ambuj Srivastava Portfolio</span> folders, upload
              images and videos with live progress, replace existing media in-place, and keep
              unpublished drafts strictly private.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <GoogleSignInButton
            label={connectingDrive ? 'Connecting Google Drive…' : 'Connect Google Drive'}
            onClick={() => void onConnectDrive()}
            disabled={connectingDrive}
          />
        </div>

        <p className="text-xs text-zinc-500">
          Your Drive access token is held strictly in browser memory for this active session and
          cleared automatically when you disconnect or sign out.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Connection & Folder Bar */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#60A5FA]">Google Drive Connected</p>
            <h2 className="font-display text-lg font-semibold text-white">
              {driveConfig?.rootFolderName || 'No Portfolio Folder Selected Yet'}
            </h2>
            <p className="text-xs text-zinc-400">
              Account: {driveEmail || driveConfig?.connectedEmail || 'Connected'}
              {driveConfig?.rootFolderId
                ? ` · ${Object.keys(driveConfig.subfolders || {}).length} subfolders linked`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleSetupFolders()}
              disabled={settingUpFolders}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C3AED] transition-colors disabled:opacity-60"
            >
              <FolderPlus className="h-4 w-4" />
              <span>
                {settingUpFolders
                  ? 'Creating Folders…'
                  : driveConfig?.rootFolderId
                  ? 'Verify Portfolio Folders'
                  : 'Create Portfolio Folders'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleOpenFolderSelector()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/5 transition-colors"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Select Existing Folder</span>
            </button>

            {!pickerMode && (
              <button
                type="button"
                onClick={() => void onDisconnectDrive()}
                className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-3.5 py-2 text-xs font-medium text-zinc-400 hover:border-red-500/40 hover:text-red-300 transition-colors"
              >
                <Unplug className="h-4 w-4" />
                <span>Disconnect</span>
              </button>
            )}
          </div>
        </div>

        {/* Select Existing Drive Folder Panel */}
        {showFolderPicker && (
          <div className="rounded-xl border border-white/10 bg-[#0B0B0F] p-4 space-y-3">
            <p className="text-xs font-medium text-zinc-300">
              Choose an existing Google Drive folder to use as your Portfolio Root (subfolders will
              be created inside it if missing):
            </p>
            {folders.length === 0 ? (
              <p className="text-xs text-zinc-500">Loading your Google Drive folders…</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                {folders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => void handleSetupFolders(folder.id)}
                    className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#13131A] px-3 py-2 text-left text-xs text-zinc-200 hover:border-[#8B5CF6] transition-colors truncate"
                  >
                    <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
                    <span className="truncate">{folder.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Multi-File Upload Zone */}
      <div className="rounded-2xl border border-dashed border-white/15 bg-[#13131A]/70 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Upload Images & Videos to Google Drive
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Select multiple files at once. Newly uploaded files remain private in Drive until
              published.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="drive-upload-folder" className="sr-only">
              Target subfolder
            </label>
            <select
              id="drive-upload-folder"
              value={uploadTargetFolderKey}
              onChange={(e) => setUploadTargetFolderKey(e.target.value)}
              className="rounded-lg border border-white/12 bg-[#0B0B0F] px-3 py-2 text-xs text-white focus:border-[#8B5CF6] focus:outline-none"
            >
              {DRIVE_SUBFOLDER_NAMES.map((name) => (
                <option key={name} value={name}>
                  Folder: {name}
                </option>
              ))}
            </select>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={(e) => {
                void handleMultiUpload(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0B0B0F] hover:bg-zinc-200 transition-colors"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Media</span>
            </button>
          </div>
        </div>

        {/* Hidden input for Replace File workflow */}
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleReplaceFileChosen}
          className="hidden"
        />

        {/* Upload Progress List */}
        {uploads.length > 0 && (
          <div className="space-y-2 border-t border-white/[0.08] pt-4">
            {uploads.slice(0, 6).map((u) => (
              <div key={u.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-200 truncate max-w-[70%]">{u.name}</span>
                  <span
                    className={`font-mono tabular-nums ${
                      u.status === 'error'
                        ? 'text-red-400'
                        : u.status === 'done'
                        ? 'text-emerald-400'
                        : 'text-[#A78BFA]'
                    }`}
                  >
                    {u.status === 'error' ? u.error || 'Error' : `${u.progress}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      u.status === 'error'
                        ? 'bg-red-500'
                        : u.status === 'done'
                        ? 'bg-emerald-500'
                        : 'bg-[#8B5CF6]'
                    }`}
                    style={{ width: `${u.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {statusMessage && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {errorMessage}
        </p>
      )}

      {/* Search, Folder Filter & Bulk Actions */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="drive-media-search" className="sr-only">
              Search Drive files
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              id="drive-media-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Drive media by filename…"
              className="w-full rounded-xl border border-white/10 bg-[#13131A] py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'image', 'video'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMediaFilter(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  mediaFilter === type
                    ? 'bg-white text-[#0B0B0F]'
                    : 'border border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}

            <button
              type="button"
              onClick={() => void loadFiles()}
              disabled={loadingFiles}
              aria-label="Refresh Drive files"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {!pickerMode && selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Selected ({selectedIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Subfolder filter buttons */}
        {driveConfig?.subfolders && Object.keys(driveConfig.subfolders).length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedFolderKey('ALL')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedFolderKey === 'ALL'
                  ? 'bg-[#8B5CF6] text-white'
                  : 'bg-[#13131A] text-zinc-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              All Media
            </button>
            {DRIVE_SUBFOLDER_NAMES.filter((n) => driveConfig.subfolders[n]).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedFolderKey(name)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  selectedFolderKey === name
                    ? 'bg-[#8B5CF6] text-white'
                    : 'bg-[#13131A] text-zinc-400 hover:text-white border border-white/[0.06]'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* File Grid */}
      {loadingFiles ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-12 text-center text-sm text-zinc-400">
          Loading Google Drive media library…
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-12 text-center text-sm text-zinc-400">
          No matching media files found in this folder. Upload images or videos above to populate
          your library.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFiles.map((file) => {
            const mediaType = classifyDriveMimeType(file.mimeType);
            const isSelected = selectedIds.includes(file.id);
            return (
              <div
                key={file.id}
                className={`rounded-xl border bg-[#13131A] overflow-hidden transition-colors ${
                  isSelected ? 'border-[#8B5CF6]' : 'border-white/[0.08]'
                }`}
              >
                <div className="relative">
                  <MediaFrame
                    url={file.thumbnailLink || ''}
                    driveFileId={file.id}
                    mediaType={mediaType}
                    alt={file.name}
                    privateAccessToken={driveToken}
                    className="aspect-video w-full"
                    imgClassName="h-full w-full object-cover"
                  />
                  {!pickerMode && (
                    <button
                      type="button"
                      onClick={() => toggleSelect(file.id)}
                      aria-label={isSelected ? `Deselect ${file.name}` : `Select ${file.name}`}
                      className="absolute top-2.5 left-2.5 rounded-md bg-[#0B0B0F]/80 p-1.5 text-white hover:bg-[#0B0B0F]"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-[#A78BFA]" />
                      ) : (
                        <Square className="h-4 w-4 text-zinc-400" />
                      )}
                    </button>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <p className="text-sm font-medium text-white truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {mediaType === 'video' ? 'Video' : 'Image'} · {formatFileSize(file.size)} ·{' '}
                      {file.shared ? 'Public' : 'Private'}
                    </p>
                  </div>

                  {pickerMode && onPickFile ? (
                    <button
                      type="button"
                      onClick={() => onPickFile(file)}
                      className="w-full rounded-lg bg-[#8B5CF6] px-3 py-2 text-xs font-semibold text-white hover:bg-[#7C3AED] transition-colors"
                    >
                      Select This Media
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {onUseFileForNewProject && (
                        <button
                          type="button"
                          onClick={() => onUseFileForNewProject(file)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#8B5CF6]/15 px-2.5 py-1.5 text-xs font-medium text-[#C4B5FD] hover:bg-[#8B5CF6]/25 transition-colors"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          <span>New Project</span>
                        </button>
                      )}
                      {mediaType === 'image' && onSetProfileImage && (
                        <button
                          type="button"
                          onClick={() => void handleProfilePhotoClick(file)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/5 transition-colors"
                        >
                          <UserCircle className="h-3.5 w-3.5" />
                          <span>Set Avatar</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTriggerReplace(file)}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/5 transition-colors"
                      >
                        <Replace className="h-3.5 w-3.5" />
                        <span>Replace</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mandatory Confirmation Modal: Delete Drive Files */}
      <ConfirmModal
        open={confirmDeleteOpen}
        title={`Delete ${selectedIds.length} Google Drive file${selectedIds.length > 1 ? 's' : ''}?`}
        description="This permanently removes the selected media from your Google Drive account. Any portfolio projects referencing these file IDs will lose their media."
        items={selectedFileNames}
        confirmLabel="Delete from Drive"
        destructive
        busy={deletingBusy}
        onConfirm={() => void handleConfirmDeleteSelected()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      {/* Mandatory Confirmation Modal: Replace Drive File */}
      <ConfirmModal
        open={Boolean(pendingReplace)}
        title="Replace existing Google Drive file?"
        description={
          pendingReplace
            ? `This will overwrite "${pendingReplace.targetFile.name}" with "${pendingReplace.newFile.name}" in your Google Drive while preserving the same file ID so linked projects update automatically.`
            : ''
        }
        confirmLabel="Overwrite File"
        busy={replacingBusy}
        onConfirm={() => void handleConfirmReplace()}
        onCancel={() => setPendingReplace(null)}
      />
    </div>
  );
}
