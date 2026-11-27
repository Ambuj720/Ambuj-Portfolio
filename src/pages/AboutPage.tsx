import { ArrowRight } from 'lucide-react';
import { SiteSettings } from '../types';
import { MediaFrame } from '../components/MediaFrame';

interface AboutPageProps {
  settings: SiteSettings;
  isAdmin: boolean;
  onNavigate: (path: string) => void;
}

export function AboutPage({ settings, isAdmin, onNavigate }: AboutPageProps) {
  return (
    <div className="mx-auto max-w-[1140px] px-5 sm:px-8 pt-12 pb-20">
      {/* Top Personal Introduction */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#13131A] overflow-hidden aspect-[3/4]">
            <MediaFrame
              url={settings.profileImageUrl}
              driveFileId={settings.profileDriveFileId}
              mediaType="image"
              alt={settings.ownerName}
              className="h-full w-full"
              imgClassName="h-full w-full object-cover object-top"
            />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#A78BFA]">About Me</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
            {settings.ownerName}
          </h1>
          <p className="mt-2 text-lg font-medium text-zinc-300">{settings.profession}</p>
          {settings.location && (
            <p className="mt-1 text-sm text-zinc-500">
              {settings.location}
              {settings.availabilityNote ? ` · ${settings.availabilityNote}` : ''}
            </p>
          )}

          <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-zinc-300 whitespace-pre-line">
            <p>{settings.aboutBio || settings.shortIntro}</p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7C3AED] transition-colors"
            >
              <span>View My Portfolio</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/5 transition-colors"
            >
              Get in Touch
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="text-sm text-[#A78BFA] hover:text-white transition-colors"
              >
                Edit Profile in Admin →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Skills & Software */}
      <section className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-12 border-t border-white/[0.08] pt-14">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Skills</h2>
          <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm text-zinc-300">
            {settings.skills.map((skill, idx) => (
              <li key={`${skill}-${idx}`} className="border-b border-white/[0.06] pb-2.5">
                {skill}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-2xl font-bold text-white">Software Knowledge</h2>
          <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm text-zinc-300">
            {settings.software.map((tool, idx) => (
              <li key={`${tool}-${idx}`} className="border-b border-white/[0.06] pb-2.5">
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Services */}
      {settings.services.length > 0 && (
        <section className="mt-16 border-t border-white/[0.08] pt-14">
          <h2 className="font-display text-2xl font-bold text-white">Services</h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {settings.services.map((service, idx) => (
              <div
                key={`${service.title}-${idx}`}
                className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6"
              >
                <p className="font-mono text-xs tabular-nums text-zinc-500">
                  {String(idx + 1).padStart(2, '0')} · {service.category}
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">
                  {service.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Experience (strictly owner-entered — never fabricated) */}
      {(settings.experience.length > 0 || isAdmin) && (
        <section className="mt-16 border-t border-white/[0.08] pt-14">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-white">Experience</h2>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="text-xs text-[#A78BFA] hover:text-white"
              >
                Manage in Admin
              </button>
            )}
          </div>
          {settings.experience.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No work experience added yet. Add your real roles and client history in the Admin
              Dashboard under Profile & About.
            </p>
          ) : (
            <div className="mt-6 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {settings.experience.map((exp, idx) => (
                <div
                  key={`${exp.role}-${idx}`}
                  className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3"
                >
                  <div className="sm:col-span-3 font-mono text-xs tabular-nums text-zinc-500 pt-1">
                    {exp.period}
                  </div>
                  <div className="sm:col-span-9">
                    <h3 className="font-display text-lg font-semibold text-white">{exp.role}</h3>
                    <p className="text-sm text-[#A78BFA] mt-0.5">{exp.organization}</p>
                    {exp.description && (
                      <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                        {exp.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Education (strictly owner-entered — never fabricated) */}
      {(settings.education.length > 0 || isAdmin) && (
        <section className="mt-16 border-t border-white/[0.08] pt-14">
          <h2 className="font-display text-2xl font-bold text-white">Education</h2>
          {settings.education.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No education entries added yet. Enter your actual academic background in the Admin
              Dashboard.
            </p>
          ) : (
            <div className="mt-6 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {settings.education.map((edu, idx) => (
                <div
                  key={`${edu.degree}-${idx}`}
                  className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3"
                >
                  <div className="sm:col-span-3 font-mono text-xs tabular-nums text-zinc-500 pt-1">
                    {edu.period}
                  </div>
                  <div className="sm:col-span-9">
                    <h3 className="font-display text-lg font-semibold text-white">{edu.degree}</h3>
                    <p className="text-sm text-zinc-300 mt-0.5">{edu.institution}</p>
                    {edu.details && (
                      <p className="mt-2 text-sm leading-relaxed text-zinc-400">{edu.details}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Achievements (strictly owner-entered — never fabricated) */}
      {(settings.achievements.length > 0 || isAdmin) && (
        <section className="mt-16 border-t border-white/[0.08] pt-14">
          <h2 className="font-display text-2xl font-bold text-white">Achievements</h2>
          {settings.achievements.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No achievements added yet. Add awards, milestones, or recognitions in the Admin
              Dashboard.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {settings.achievements.map((ach, idx) => (
                <div
                  key={`${ach.title}-${idx}`}
                  className="rounded-xl border border-white/[0.08] bg-[#13131A] p-5"
                >
                  {ach.year && (
                    <p className="font-mono text-xs tabular-nums text-[#60A5FA]">{ach.year}</p>
                  )}
                  <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                    {ach.title}
                  </h3>
                  {ach.description && (
                    <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{ach.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
