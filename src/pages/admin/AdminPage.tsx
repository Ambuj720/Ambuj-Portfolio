import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  FolderKanban,
  HardDrive,
  Inbox,
  LayoutTemplate,
  Lock,
  LogOut,
  UserPen,
} from 'lucide-react';
import {
  AdminDriveConfig,
  DriveFileItem,
  Inquiry,
  Project,
  SiteSettings,
} from '../../types';
import { AUTHORIZED_ADMIN_EMAIL } from '../../data/defaults';
import {
  isAuthorizedAdminUser,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../../services/firebase';
import {
  connectGoogleDrive,
  disconnectGoogleDrive,
  subscribeDriveAuth,
} from '../../services/driveAuth';
import {
  saveSiteSettings,
  subscribeAdminDriveConfig,
  subscribeAllProjectsAdmin,
  subscribeInquiriesAdmin,
} from '../../services/portfolioStore';
import { resolveDriveImageUrl } from '../../utils/portfolioLogic';
import { BrandMark } from '../../components/BrandMark';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { AdminProjectsPanel } from './AdminProjectsPanel';
import { AdminDrivePanel } from './AdminDrivePanel';
import { AdminProfilePanel } from './AdminProfilePanel';
import { AdminSitePanel } from './AdminSitePanel';
import { AdminInquiriesPanel } from './AdminInquiriesPanel';

interface AdminPageProps {
  authReady: boolean;
  adminUser: User | null;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

type AdminTab = 'projects' | 'drive' | 'profile' | 'site' | 'inquiries';

export function AdminPage({ authReady, adminUser, settings, onNavigate }: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // Admin Firestore state
  const [adminProjects, setAdminProjects] = useState<Project[]>([]);
  const [driveConfig, setDriveConfig] = useState<AdminDriveConfig | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  // Google Drive OAuth session state (strictly in memory)
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [driveEmail, setDriveEmail] = useState<string | null>(null);
  const [connectingDrive, setConnectingDrive] = useState(false);
  const [driveAuthError, setDriveAuthError] = useState('');
  const [prefilledDriveFile, setPrefilledDriveFile] = useState<DriveFileItem | null>(null);

  const isOwner = isAuthorizedAdminUser(adminUser);

  // Subscribe to Drive OAuth state
  useEffect(() => {
    return subscribeDriveAuth(
      (user, token) => {
        setDriveToken(token);
        setDriveEmail(user.email || null);
      },
      () => {
        setDriveToken(null);
        setDriveEmail(null);
      }
    );
  }, []);

  // Attach Admin Firestore listeners ONLY when verified owner is authenticated
  useEffect(() => {
    if (!authReady || !isOwner) return;
    const unsubProjects = subscribeAllProjectsAdmin(setAdminProjects);
    const unsubDrive = subscribeAdminDriveConfig(setDriveConfig);
    const unsubInquiries = subscribeInquiriesAdmin(setInquiries);
    return () => {
      unsubProjects();
      unsubDrive();
      unsubInquiries();
    };
  }, [authReady, isOwner]);

  const handleAdminSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      const user = await signInAdminWithGoogle();
      if (!isAuthorizedAdminUser(user)) {
        await signOutAdmin();
        setAuthError(
          `Access denied for ${user.email || 'this account'}. Only ${AUTHORIZED_ADMIN_EMAIL} can manage this portfolio.`
        );
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Allow popups and try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleConnectDrive = async () => {
    setConnectingDrive(true);
    setDriveAuthError('');
    try {
      const res = await connectGoogleDrive();
      setDriveToken(res.accessToken);
      setDriveEmail(res.user.email || null);
    } catch (err) {
      setDriveAuthError(
        err instanceof Error ? err.message : 'Could not connect Google Drive account.'
      );
    } finally {
      setConnectingDrive(false);
    }
  };

  const handleDisconnectDrive = async () => {
    await disconnectGoogleDrive();
    setDriveToken(null);
    setDriveEmail(null);
  };

  const handleAdminLogout = async () => {
    await handleDisconnectDrive();
    await signOutAdmin();
  };

  const handleSetProfileImageFromDrive = async (file: DriveFileItem) => {
    const publicUrl = resolveDriveImageUrl(file.id);
    await saveSiteSettings({
      ...settings,
      profileDriveFileId: file.id,
      profileImageUrl: publicUrl,
    });
  };

  // Private Owner-Only Sign-In Gate (No public registration)
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center px-6">
        <p className="text-sm text-zinc-400">Checking admin session…</p>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex flex-col items-center justify-center px-5 py-16">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#13131A] p-8 space-y-6">
          <div className="flex items-center justify-between">
            <BrandMark name={settings.ownerName} />
            <Lock className="h-4 w-4 text-zinc-500" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-white">Private Admin Dashboard</h1>
            <p className="text-sm leading-relaxed text-zinc-400">
              Restricted exclusively to <span className="text-zinc-200">{settings.ownerName}</span>.
              Sign in with your authorized Google account to manage projects, Google Drive media,
              profile details, and client inquiries. No public registration is enabled.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300 leading-relaxed">
              {authError}
            </div>
          )}

          <div className="pt-1">
            <GoogleSignInButton
              label={signingIn ? 'Signing in…' : 'Sign in with Google'}
              onClick={() => void handleAdminSignIn()}
              disabled={signingIn}
              className="w-full"
            />
          </div>

          <div className="border-t border-white/[0.08] pt-5 space-y-2 text-xs text-zinc-500">
            <p className="text-zinc-400 font-medium">Owner Workflow</p>
            <p>
              1. Sign in with your owner Google account ({AUTHORIZED_ADMIN_EMAIL})
              <br />
              2. Connect Google Drive &amp; create your portfolio folder hierarchy
              <br />
              3. Upload media, create/preview projects, and publish live
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Public Portfolio</span>
          </button>
        </div>
      </div>
    );
  }

  const unreadCount = inquiries.filter((i) => i.status === 'new').length;

  const TABS: { id: AdminTab; label: string; icon: typeof FolderKanban; count?: number }[] = [
    { id: 'projects', label: 'Projects', icon: FolderKanban, count: adminProjects.length },
    { id: 'drive', label: 'Drive Media', icon: HardDrive },
    { id: 'profile', label: 'Profile & About', icon: UserPen },
    { id: 'site', label: 'Site & Links', icon: LayoutTemplate },
    { id: 'inquiries', label: 'Inquiries', icon: Inbox, count: unreadCount },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0B0F]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="shrink-0"
            >
              <BrandMark name={settings.ownerName} />
            </a>
            <span className="hidden sm:inline text-xs text-zinc-500 whitespace-nowrap">
              Admin Workspace
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-lg border border-white/12 px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/5 whitespace-nowrap"
            >
              View Live Site
            </button>
            <button
              type="button"
              onClick={() => void handleAdminLogout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:border-red-500/40 hover:text-red-300 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar / Mobile Tab Navigation */}
        <aside className="lg:col-span-3 space-y-6">
          <nav
            aria-label="Admin sections"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-white/90' : 'text-zinc-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Session Summary Card */}
          <div className="hidden lg:block rounded-xl border border-white/[0.08] bg-[#13131A] p-4 space-y-2 text-xs">
            <p className="font-medium text-zinc-200">Signed-In Owner</p>
            <p className="text-zinc-400 truncate">{adminUser?.email}</p>
            <div className="border-t border-white/[0.06] pt-2.5 mt-2.5 space-y-1">
              <p className="text-zinc-400">
                Google Drive:{' '}
                <span className={driveToken ? 'text-emerald-400' : 'text-amber-400'}>
                  {driveToken ? 'Connected' : 'Not Connected'}
                </span>
              </p>
              {driveConfig?.rootFolderName && (
                <p className="text-zinc-500 truncate">Folder: {driveConfig.rootFolderName}</p>
              )}
            </div>
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <main className="lg:col-span-9 min-w-0 space-y-6">
          {driveAuthError && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
              {driveAuthError}
            </p>
          )}

          {activeTab === 'projects' && (
            <AdminProjectsPanel
              projects={adminProjects}
              settings={settings}
              driveToken={driveToken}
              driveEmail={driveEmail}
              driveConfig={driveConfig}
              connectingDrive={connectingDrive}
              onConnectDrive={handleConnectDrive}
              onDisconnectDrive={handleDisconnectDrive}
              prefilledDriveFile={prefilledDriveFile}
              onClearPrefilledDriveFile={() => setPrefilledDriveFile(null)}
            />
          )}

          {activeTab === 'drive' && (
            <AdminDrivePanel
              driveToken={driveToken}
              driveEmail={driveEmail}
              driveConfig={driveConfig}
              connectingDrive={connectingDrive}
              onConnectDrive={handleConnectDrive}
              onDisconnectDrive={handleDisconnectDrive}
              onUseFileForNewProject={(file) => {
                setPrefilledDriveFile(file);
                setActiveTab('projects');
              }}
              onSetProfileImage={handleSetProfileImageFromDrive}
            />
          )}

          {activeTab === 'profile' && (
            <AdminProfilePanel
              settings={settings}
              driveToken={driveToken}
              driveConfig={driveConfig}
            />
          )}

          {activeTab === 'site' && <AdminSitePanel settings={settings} />}

          {activeTab === 'inquiries' && <AdminInquiriesPanel inquiries={inquiries} />}
        </main>
      </div>
    </div>
  );
}
