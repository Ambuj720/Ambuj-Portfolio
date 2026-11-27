import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { DEFAULT_SITE_SETTINGS, STARTER_PROJECTS } from './data/defaults';
import { Project, SiteSettings } from './types';
import { auth, isAuthorizedAdminUser } from './services/firebase';
import { subscribePublicProjects, subscribeSiteSettings } from './services/portfolioStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LightboxItem, LightboxModal } from './components/LightboxModal';
import { HomePage } from './pages/HomePage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/admin/AdminPage';

function normalizePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

function AppShell() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [publicProjects, setPublicProjects] = useState<Project[]>(STARTER_PROJECTS);
  const [authReady, setAuthReady] = useState(false);
  const [adminUser, setAdminUser] = useState<User | null>(null);

  const [lightboxState, setLightboxState] = useState<{
    items: LightboxItem[];
    index: number;
  } | null>(null);

  // History navigation sync
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const next = normalizePath(path);
    if (next !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', next);
    }
    setCurrentPath(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Auth listener
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setAdminUser(user);
      setAuthReady(true);
    });
  }, []);

  // Public live Firestore listeners (site_settings/main + published projects)
  useEffect(() => {
    const unsubSettings = subscribeSiteSettings(setSettings);
    const unsubProjects = subscribePublicProjects((projects) => {
      setPublicProjects(projects);
    });
    return () => {
      unsubSettings();
      unsubProjects();
    };
  }, []);

  // Keep page document title synchronized with owner name & route
  useEffect(() => {
    const name = settings.ownerName || 'Ambuj Srivastava';
    const routeTitles: Record<string, string> = {
      '/': `${name} — ${settings.profession}`,
      '/portfolio': `My Portfolio — ${name}`,
      '/graphic-design': `Graphic Design — ${name}`,
      '/video-editing': `Video Editing — ${name}`,
      '/reels-shorts': `Reels & Shorts — ${name}`,
      '/youtube-thumbnails': `YouTube Thumbnails — ${name}`,
      '/about': `About Me — ${name}`,
      '/contact': `Contact — ${name}`,
      '/admin': `Admin Dashboard — ${name}`,
    };
    document.title = routeTitles[currentPath] || `${name} — Portfolio`;
  }, [currentPath, settings.ownerName, settings.profession]);

  const openProjectDetail = useCallback(
    (project: Project) => {
      navigate(`/project/${project.slug || project.id}`);
    },
    [navigate]
  );

  const openSingleLightbox = useCallback((project: Project) => {
    setLightboxState({
      items: [
        {
          title: project.title,
          subtitle: `${project.category}${project.year ? ` · ${project.year}` : ''}`,
          url: project.mediaUrl || project.coverImageUrl,
          driveFileId: project.mediaDriveFileId || project.coverDriveFileId,
          mediaType: project.mediaType,
        },
      ],
      index: 0,
    });
  }, []);

  const openLightboxItems = useCallback((items: LightboxItem[], startIndex: number) => {
    setLightboxState({ items, index: startIndex });
  }, []);

  // Admin route renders its own dedicated workspace chrome
  if (currentPath === '/admin') {
    return (
      <AdminPage
        authReady={authReady}
        adminUser={adminUser}
        settings={settings}
        onNavigate={navigate}
      />
    );
  }

  const isProjectRoute = currentPath.startsWith('/project/');
  const projectSlugOrId = isProjectRoute ? decodeURIComponent(currentPath.slice('/project/'.length)) : '';
  const matchedProject = isProjectRoute
    ? publicProjects.find((p) => p.slug === projectSlugOrId || p.id === projectSlugOrId) || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0F] text-[#F8FAFC]">
      <Navbar
        currentPath={currentPath}
        ownerName={settings.ownerName}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {currentPath === '/' && (
          <HomePage
            settings={settings}
            projects={publicProjects}
            onNavigate={navigate}
            onOpenProject={openProjectDetail}
            onOpenLightbox={openSingleLightbox}
          />
        )}

        {currentPath === '/portfolio' && (
          <PortfolioPage
            section="all"
            settings={settings}
            projects={publicProjects}
            onNavigate={navigate}
            onOpenProject={openProjectDetail}
            onOpenLightbox={openSingleLightbox}
          />
        )}

        {currentPath === '/graphic-design' && (
          <PortfolioPage
            section="graphic-design"
            settings={settings}
            projects={publicProjects}
            onNavigate={navigate}
            onOpenProject={openProjectDetail}
            onOpenLightbox={openSingleLightbox}
          />
        )}

        {currentPath === '/video-editing' && (
          <PortfolioPage
            section="video-editing"
            settings={settings}
            projects={publicProjects}
            onNavigate={navigate}
            onOpenProject={openProjectDetail}
            onOpenLightbox={openSingleLightbox}
          />
        )}

        {currentPath === '/reels-shorts' && (
          <PortfolioPage
            section="reels-shorts"
            settings={settings}
            projects={publicProjects}
            onNavigate={navigate}
            onOpenProject={openProjectDetail}
            onOpenLightbox={openSingleLightbox}
          />
        )}

        {currentPath === '/youtube-thumbnails' && (
          <PortfolioPage
            section="youtube-thumbnails"
            settings={settings}
            projects={publicProjects}
            onNavigate={navigate}
            onOpenProject={openProjectDetail}
            onOpenLightbox={openSingleLightbox}
          />
        )}

        {isProjectRoute && (
          <ProjectDetailPage
            project={matchedProject}
            allProjects={publicProjects}
            onNavigate={navigate}
            onOpenProject={openProjectDetail}
            onOpenLightboxItems={openLightboxItems}
          />
        )}

        {currentPath === '/about' && (
          <AboutPage
            settings={settings}
            isAdmin={isAuthorizedAdminUser(adminUser)}
            onNavigate={navigate}
          />
        )}

        {currentPath === '/contact' && (
          <ContactPage settings={settings} isAdmin={isAuthorizedAdminUser(adminUser)} />
        )}

        {/* Fallback for unknown paths */}
        {![
          '/',
          '/portfolio',
          '/graphic-design',
          '/video-editing',
          '/reels-shorts',
          '/youtube-thumbnails',
          '/about',
          '/contact',
        ].includes(currentPath) &&
          !isProjectRoute && (
            <HomePage
              settings={settings}
              projects={publicProjects}
              onNavigate={navigate}
              onOpenProject={openProjectDetail}
              onOpenLightbox={openSingleLightbox}
            />
          )}
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      {lightboxState && (
        <LightboxModal
          items={lightboxState.items}
          activeIndex={lightboxState.index}
          onClose={() => setLightboxState(null)}
          onNavigateIndex={(idx) =>
            setLightboxState((prev) => (prev ? { ...prev, index: idx } : null))
          }
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
