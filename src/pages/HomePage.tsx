import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Project, SiteSettings } from '../types';
import { filterProjects } from '../utils/portfolioLogic';
import { MediaFrame } from '../components/MediaFrame';
import { ProjectCard } from '../components/ProjectCard';

interface HomePageProps {
  settings: SiteSettings;
  projects: Project[];
  onNavigate: (path: string) => void;
  onOpenProject: (project: Project) => void;
  onOpenLightbox: (project: Project) => void;
}

const DISCIPLINES = [
  {
    index: '01',
    title: 'Graphic Design',
    subtitle: 'Logos, Brand Identity, Posters & Social Creatives',
    path: '/graphic-design',
  },
  {
    index: '02',
    title: 'Video Editing',
    subtitle: 'Long-Form Edits, Promotional Films & Color Grading',
    path: '/video-editing',
  },
  {
    index: '03',
    title: 'Reels & Shorts',
    subtitle: 'High-Retention Vertical Edits for Instagram & YouTube',
    path: '/reels-shorts',
  },
  {
    index: '04',
    title: 'YouTube Thumbnails',
    subtitle: 'High-Contrast Key Visuals Built for Click-Through',
    path: '/youtube-thumbnails',
  },
];

export function HomePage({
  settings,
  projects,
  onNavigate,
  onOpenProject,
  onOpenLightbox,
}: HomePageProps) {
  const publishedProjects = filterProjects(projects, { includeDrafts: false });
  const featuredProjects = filterProjects(projects, { featuredOnly: true, includeDrafts: false });
  const showcaseProjects =
    featuredProjects.length > 0 ? featuredProjects.slice(0, 6) : publishedProjects.slice(0, 6);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
      {/* Split-Screen Editorial Hero */}
      <section className="pt-8 pb-14 lg:pt-12 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#A78BFA]">
              {settings.ownerName} · {settings.profession}
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.4rem,4.6vw,4.15rem)] font-bold leading-[1.06] tracking-tight text-white">
              {settings.heroHeading}
            </h1>

            <p className="mt-5 text-lg sm:text-xl leading-relaxed text-zinc-200 max-w-2xl">
              {settings.heroSubtitle}
            </p>

            <p className="mt-4 text-[15px] leading-relaxed text-zinc-400 max-w-[62ch]">
              {settings.shortIntro}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="/portfolio"
                onClick={(e) => handleLink(e, '/portfolio')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#7C3AED] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0F]"
              >
                <span>View My Work</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="/contact"
                onClick={(e) => handleLink(e, '/contact')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/[0.08] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
              >
                <span>Contact Me</span>
              </a>
            </div>

            {settings.availabilityNote && (
              <p className="mt-6 text-xs text-zinc-400">
                {settings.location} · {settings.availabilityNote}
              </p>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[360px] sm:min-h-[440px] lg:min-h-[470px] rounded-2xl border border-white/10 bg-[#13131A] overflow-hidden">
              <MediaFrame
                url={settings.profileImageUrl}
                driveFileId={settings.profileDriveFileId}
                mediaType="image"
                alt={`${settings.ownerName} — ${settings.profession}`}
                className="h-full w-full"
                imgClassName="h-full w-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0B0F]/90 via-[#0B0B0F]/35 to-transparent p-6">
                <p className="font-display text-lg font-semibold text-white">
                  {settings.ownerName}
                </p>
                <p className="text-xs text-zinc-300 mt-0.5">{settings.profession}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Discipline Navigation Strip */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-white/[0.08] pt-8">
          {DISCIPLINES.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => handleLink(e, item.path)}
              className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#13131A]/70 p-5 transition-colors duration-150 hover:border-white/20 hover:bg-[#161620] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tabular-nums text-zinc-500">{item.index}</span>
                <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </div>
              <div className="mt-4">
                <h2 className="font-display text-base font-semibold text-white group-hover:text-[#A78BFA] transition-colors">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.subtitle}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Featured Projects */}
      <section className="py-16 border-t border-white/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#A78BFA]">Selected Showcase</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Featured Projects
            </h2>
          </div>
          <a
            href="/portfolio"
            onClick={(e) => handleLink(e, '/portfolio')}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
          >
            <span>Explore Full Portfolio</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {showcaseProjects.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#13131A] p-12 text-center">
            <p className="text-zinc-400 text-sm">
              No published projects yet. Sign in to the Admin Dashboard to publish your work.
            </p>
          </div>
        ) : (
          <div className="mt-10 columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            {showcaseProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onOpenDetail={onOpenProject}
                onOpenLightbox={onOpenLightbox}
              />
            ))}
          </div>
        )}
      </section>

      {/* Creative Services */}
      <section className="py-16 border-t border-white/[0.08]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium text-[#60A5FA]">What I Craft</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
              Creative Services
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">
              End-to-end visual design and post-production tailored for creators, personal brands,
              and modern digital teams.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {settings.services.map((service, index) => (
              <div
                key={`${service.title}-${index}`}
                className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start"
              >
                <div className="sm:col-span-2 font-mono text-sm tabular-nums text-zinc-500">
                  {String(index + 1).padStart(2, '0')}.
                </div>
                <div className="sm:col-span-10">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-white">
                      {service.title}
                    </h3>
                    <span className="text-xs text-zinc-500">{service.category}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {service.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Skills & Software */}
      <section className="py-16 border-t border-white/[0.08]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <p className="text-xs font-medium text-[#A78BFA]">Core Capabilities</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Skills & Craft
            </h2>
            <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm text-zinc-300">
              {settings.skills.map((skill, idx) => (
                <li
                  key={`${skill}-${idx}`}
                  className="border-b border-white/[0.06] pb-2.5 flex items-center justify-between"
                >
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-medium text-[#60A5FA]">Production Stack</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Software & Tools
            </h2>
            <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm text-zinc-300">
              {settings.software.map((tool, idx) => (
                <li
                  key={`${tool}-${idx}`}
                  className="border-b border-white/[0.06] pb-2.5 flex items-center justify-between"
                >
                  <span>{tool}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Direct Personal CTA */}
      <section className="mt-8 rounded-2xl border border-white/[0.08] bg-[#13131A] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A78BFA]">Work With {settings.ownerName}</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Have a visual project, channel, or campaign in mind?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Reach out directly for graphic design, YouTube thumbnails, brand identity, or video
            editing collaborations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="/contact"
            onClick={(e) => handleLink(e, '/contact')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] transition-colors whitespace-nowrap"
          >
            <span>Start a Conversation</span>
            <ArrowRight className="h-4 w-4" />
          </a>
          <a
            href="/about"
            onClick={(e) => handleLink(e, '/about')}
            className="inline-flex items-center rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            About Me
          </a>
        </div>
      </section>
    </div>
  );
}
