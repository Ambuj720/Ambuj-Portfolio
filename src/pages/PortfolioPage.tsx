import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Project, SiteSettings } from '../types';
import {
  filterProjects,
  matchesSection,
  PortfolioSectionFilter,
} from '../utils/portfolioLogic';
import { ProjectCard } from '../components/ProjectCard';

interface PortfolioPageProps {
  section: PortfolioSectionFilter;
  settings: SiteSettings;
  projects: Project[];
  onNavigate: (path: string) => void;
  onOpenProject: (project: Project) => void;
  onOpenLightbox: (project: Project) => void;
}

const SECTION_COPY: Record<
  PortfolioSectionFilter,
  { kicker: string; heading: string; description: string }
> = {
  all: {
    kicker: 'Complete Archive',
    heading: 'My Portfolio',
    description:
      'Explore graphic design, brand identities, YouTube thumbnails, video edits, Instagram Reels, and YouTube Shorts.',
  },
  'graphic-design': {
    kicker: 'Visual Identity & Print',
    heading: 'Graphic Design',
    description:
      'Logos, brand identity systems, posters, social media creatives, and visual layouts crafted with typographic discipline.',
  },
  'video-editing': {
    kicker: 'Post-Production & Motion',
    heading: 'Video Editing',
    description:
      'Promotional films, creator edits, color grading, and narrative cuts engineered for pacing and audience retention.',
  },
  'reels-shorts': {
    kicker: 'Short-Form Vertical Video',
    heading: 'Reels & Shorts',
    description:
      'High-energy 9:16 Instagram Reels and YouTube Shorts with tight pacing, motion callouts, and sharp sound design.',
  },
  'youtube-thumbnails': {
    kicker: 'Creator Packaging',
    heading: 'YouTube Thumbnails',
    description:
      'High-impact 16:9 thumbnail designs built for visual hierarchy, clarity on mobile feeds, and stronger click-through.',
  },
};

const SECTION_TABS: { label: string; section: PortfolioSectionFilter; path: string }[] = [
  { label: 'All Work', section: 'all', path: '/portfolio' },
  { label: 'Graphic Design', section: 'graphic-design', path: '/graphic-design' },
  { label: 'Video Editing', section: 'video-editing', path: '/video-editing' },
  { label: 'Reels & Shorts', section: 'reels-shorts', path: '/reels-shorts' },
  { label: 'YouTube Thumbnails', section: 'youtube-thumbnails', path: '/youtube-thumbnails' },
];

export function PortfolioPage({
  section,
  settings,
  projects,
  onNavigate,
  onOpenProject,
  onOpenLightbox,
}: PortfolioPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const meta = SECTION_COPY[section];

  const availableCategories = useMemo(() => {
    const matching = settings.categories.filter((cat) => matchesSection(cat, section));
    return ['All', ...matching];
  }, [settings.categories, section]);

  const effectiveCategory = availableCategories.includes(selectedCategory)
    ? selectedCategory
    : 'All';

  const filteredProjects = useMemo(
    () =>
      filterProjects(projects, {
        section,
        category: effectiveCategory,
        search: searchQuery,
        includeDrafts: false,
      }),
    [projects, section, effectiveCategory, searchQuery]
  );

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 pt-12 pb-16">
      {/* Header */}
      <div className="max-w-3xl">
        <p className="text-xs font-medium text-[#A78BFA]">{meta.kicker}</p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
          {meta.heading}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-zinc-400">{meta.description}</p>
      </div>

      {/* Section Switcher Bar (Links to all Portfolio Disciplines) */}
      <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-5">
        {SECTION_TABS.map((tab) => {
          const active = tab.section === section;
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                onNavigate(tab.path);
              }}
              aria-pressed={active}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${
                active
                  ? 'bg-[#8B5CF6] text-white'
                  : 'bg-[#13131A] text-zinc-300 border border-white/[0.08] hover:border-white/20 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Category Filters */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative w-full lg:max-w-md">
          <label htmlFor="portfolio-search" className="sr-only">
            Search portfolio projects
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            id="portfolio-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, category, tag, or tool…"
            className="w-full rounded-xl border border-white/10 bg-[#13131A] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-zinc-500 focus:border-[#8B5CF6] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search query"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="text-xs font-mono tabular-nums text-zinc-400">
          {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'} shown
        </p>
      </div>

      {/* Category Filter Buttons (when section contains multiple categories) */}
      {availableCategories.length > 2 && (
        <div
          role="group"
          aria-label="Filter projects by category"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          {availableCategories.map((category) => {
            const isSelected = effectiveCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={isSelected}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${
                  isSelected
                    ? 'bg-white text-[#0B0B0F]'
                    : 'bg-transparent text-zinc-400 border border-white/[0.08] hover:text-white hover:border-white/20'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      )}

      {/* Masonry Grid */}
      {filteredProjects.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-white/[0.08] bg-[#13131A] p-12 text-center space-y-3">
          <h2 className="font-display text-xl font-semibold text-white">No matching projects</h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Try clearing your search filter or switch to another category to browse more work.
          </p>
          {(searchQuery || effectiveCategory !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-2 inline-flex rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/5"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div
          data-testid="portfolio-masonry-grid"
          className="mt-10 columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6"
        >
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onOpenDetail={onOpenProject}
              onOpenLightbox={onOpenLightbox}
            />
          ))}
        </div>
      )}
    </div>
  );
}
