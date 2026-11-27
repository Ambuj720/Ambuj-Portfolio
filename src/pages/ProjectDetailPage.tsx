import { ArrowLeft, Maximize2 } from 'lucide-react';
import { Project } from '../types';
import { filterProjects } from '../utils/portfolioLogic';
import { MediaFrame } from '../components/MediaFrame';
import { ProjectCard } from '../components/ProjectCard';
import { LightboxItem } from '../components/LightboxModal';

interface ProjectDetailPageProps {
  project: Project | null;
  allProjects: Project[];
  onNavigate: (path: string) => void;
  onOpenProject: (project: Project) => void;
  onOpenLightboxItems: (items: LightboxItem[], startIndex: number) => void;
  privateAccessToken?: string | null;
  isPreviewModal?: boolean;
}

export function ProjectDetailPage({
  project,
  allProjects,
  onNavigate,
  onOpenProject,
  onOpenLightboxItems,
  privateAccessToken = null,
  isPreviewModal = false,
}: ProjectDetailPageProps) {
  if (!project) {
    return (
      <div className="mx-auto max-w-[900px] px-5 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-white">Project not found</h1>
        <p className="text-sm text-zinc-400">
          This project may have been moved or unpublished.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/portfolio')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#7C3AED]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Portfolio</span>
        </button>
      </div>
    );
  }

  const lightboxItems: LightboxItem[] = [
    {
      title: project.title,
      subtitle: `${project.category}${project.year ? ` · ${project.year}` : ''}`,
      url: project.mediaUrl || project.coverImageUrl,
      driveFileId: project.mediaDriveFileId || project.coverDriveFileId,
      mediaType: project.mediaType,
    },
    ...(project.gallery || []).map((g, idx) => ({
      title: g.caption || `${project.title} — Frame ${idx + 2}`,
      subtitle: project.category,
      url: g.url,
      driveFileId: g.driveFileId,
      mediaType: g.mediaType,
    })),
  ];

  const relatedProjects = filterProjects(allProjects, { includeDrafts: false })
    .filter((p) => p.id !== project.id)
    .slice(0, 3);

  return (
    <article className={`mx-auto max-w-[1140px] px-5 sm:px-8 ${isPreviewModal ? 'py-6' : 'pt-10 pb-20'}`}>
      {!isPreviewModal && (
        <button
          type="button"
          onClick={() => onNavigate('/portfolio')}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Portfolio</span>
        </button>
      )}

      {/* Editorial Header */}
      <header className="mt-6 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <span className={project.mediaType === 'video' ? 'text-[#60A5FA]' : 'text-[#A78BFA]'}>
            {project.category}
          </span>
          {project.year && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{project.year}</span>
            </>
          )}
          {project.clientOrContext && (
            <>
              <span aria-hidden="true">·</span>
              <span>{project.clientOrContext}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{project.mediaType === 'video' ? 'Video Production' : 'Graphic Design'}</span>
        </div>

        <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
          {project.title}
        </h1>
      </header>

      {/* Primary Media Canvas */}
      <div className="mt-8 relative group rounded-2xl border border-white/10 bg-[#13131A] overflow-hidden">
        <MediaFrame
          url={project.mediaUrl || project.coverImageUrl}
          driveFileId={project.mediaDriveFileId || project.coverDriveFileId}
          mediaType={project.mediaType}
          alt={project.title}
          interactiveVideo={project.mediaType === 'video'}
          privateAccessToken={privateAccessToken}
          className={
            project.aspectRatio === '9:16'
              ? 'mx-auto max-w-md aspect-[9/16]'
              : project.aspectRatio === '3:4'
              ? 'mx-auto max-w-2xl aspect-[3/4]'
              : 'w-full aspect-video'
          }
          imgClassName="h-full w-full object-contain bg-[#0E0E14]"
        />

        <button
          type="button"
          onClick={() => onOpenLightboxItems(lightboxItems, 0)}
          aria-label="Open media in fullscreen viewer"
          className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B0B0F]/80 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-sm hover:bg-[#0B0B0F] transition-colors"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span>Full Screen</span>
        </button>
      </div>

      {/* Narrative & Credits Grid */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 border-t border-white/[0.08] pt-8">
        <div className="lg:col-span-8">
          <h2 className="font-display text-xl font-semibold text-white">Project Overview</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-zinc-300 whitespace-pre-line">
            {project.description || 'No project overview provided yet.'}
          </p>
        </div>

        <aside className="lg:col-span-4 space-y-6 text-sm">
          <div>
            <p className="text-xs text-zinc-500">Discipline</p>
            <p className="mt-1 text-zinc-200 font-medium">{project.category}</p>
          </div>

          {project.toolsUsed.length > 0 && (
            <div>
              <p className="text-xs text-zinc-500">Software & Tools</p>
              <p className="mt-1 text-zinc-300 leading-relaxed">
                {project.toolsUsed.join(' · ')}
              </p>
            </div>
          )}

          {project.tags.length > 0 && (
            <div>
              <p className="text-xs text-zinc-500">Keywords</p>
              <p className="mt-1 text-zinc-400 leading-relaxed">{project.tags.join(' · ')}</p>
            </div>
          )}
        </aside>
      </div>

      {/* Additional Gallery Media */}
      {project.gallery && project.gallery.length > 0 && (
        <section className="mt-14 border-t border-white/[0.08] pt-10">
          <h2 className="font-display text-xl font-semibold text-white">Additional Frames</h2>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {project.gallery.map((item, idx) => (
              <button
                key={`${item.driveFileId || item.url}-${idx}`}
                type="button"
                onClick={() => onOpenLightboxItems(lightboxItems, idx + 1)}
                className="group text-left rounded-2xl border border-white/[0.08] bg-[#13131A] overflow-hidden hover:border-white/20 transition-colors"
              >
                <MediaFrame
                  url={item.url}
                  driveFileId={item.driveFileId}
                  mediaType={item.mediaType}
                  alt={item.caption || `${project.title} frame ${idx + 2}`}
                  privateAccessToken={privateAccessToken}
                  className="aspect-[4/3] w-full"
                  imgClassName="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
                {item.caption && (
                  <p className="p-4 text-xs text-zinc-400">{item.caption}</p>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Related Projects */}
      {!isPreviewModal && relatedProjects.length > 0 && (
        <section className="mt-16 border-t border-white/[0.08] pt-12">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-white">More Work</h2>
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              View All
            </button>
          </div>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProjects.map((rel) => (
              <ProjectCard
                key={rel.id}
                project={rel}
                onOpenDetail={onOpenProject}
                onOpenLightbox={(p) =>
                  onOpenLightboxItems(
                    [
                      {
                        title: p.title,
                        subtitle: p.category,
                        url: p.mediaUrl || p.coverImageUrl,
                        driveFileId: p.mediaDriveFileId || p.coverDriveFileId,
                        mediaType: p.mediaType,
                      },
                    ],
                    0
                  )
                }
              />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
