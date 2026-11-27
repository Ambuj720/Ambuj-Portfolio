import { ArrowUpRight, Maximize2 } from 'lucide-react';
import { Project } from '../types';
import { MediaFrame } from './MediaFrame';

interface ProjectCardProps {
  project: Project;
  onOpenDetail: (project: Project) => void;
  onOpenLightbox: (project: Project) => void;
}

const ASPECT_CLASS: Record<Project['aspectRatio'], string> = {
  '16:9': 'aspect-video',
  '4:3': 'aspect-[4/3]',
  '3:4': 'aspect-[3/4]',
  '9:16': 'aspect-[9/16]',
  '1:1': 'aspect-square',
};

export function ProjectCard({ project, onOpenDetail, onOpenLightbox }: ProjectCardProps) {
  const aspectClass = ASPECT_CLASS[project.aspectRatio] || 'aspect-[4/3]';

  return (
    <article className="group break-inside-avoid rounded-2xl border border-white/[0.08] bg-[#13131A] overflow-hidden transition-colors duration-200 hover:border-white/20">
      <div className="relative">
        <a
          href={`/project/${project.slug}`}
          onClick={(e) => {
            e.preventDefault();
            onOpenDetail(project);
          }}
          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          aria-label={`View project ${project.title}`}
        >
          <MediaFrame
            url={project.coverImageUrl || project.mediaUrl}
            driveFileId={project.coverDriveFileId || project.mediaDriveFileId}
            mediaType={project.mediaType}
            alt={project.title}
            className={`w-full ${aspectClass}`}
            imgClassName="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </a>

        <button
          type="button"
          onClick={() => onOpenLightbox(project)}
          aria-label={`Fullscreen preview of ${project.title}`}
          className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#0B0B0F]/75 text-zinc-200 opacity-0 backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#0B0B0F] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      <div className="p-5">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className={project.mediaType === 'video' ? 'text-[#60A5FA]' : 'text-[#A78BFA]'}>
            {project.category}
          </span>
          {project.year && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{project.year}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{project.mediaType === 'video' ? 'Video' : 'Visual'}</span>
        </div>

        <a
          href={`/project/${project.slug}`}
          onClick={(e) => {
            e.preventDefault();
            onOpenDetail(project);
          }}
          className="mt-2 flex items-start justify-between gap-3 group/title focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded"
        >
          <h3 className="font-display text-lg font-semibold leading-snug text-white group-hover/title:text-[#A78BFA] transition-colors">
            {project.title}
          </h3>
          <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-150 group-hover/title:translate-x-0.5 group-hover/title:-translate-y-0.5 group-hover/title:text-white" />
        </a>

        {project.description && (
          <p className="mt-2 text-sm leading-relaxed text-zinc-400 line-clamp-2">
            {project.description}
          </p>
        )}
      </div>
    </article>
  );
}
