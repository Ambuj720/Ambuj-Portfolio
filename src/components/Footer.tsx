import { SiteSettings } from '../types';
import { buildWhatsappUrl, sanitizeExternalUrl } from '../utils/portfolioLogic';
import { BrandMark } from './BrandMark';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

const SECTION_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'My Portfolio', path: '/portfolio' },
  { label: 'Graphic Design', path: '/graphic-design' },
  { label: 'Video Editing', path: '/video-editing' },
  { label: 'Reels & Shorts', path: '/reels-shorts' },
  { label: 'YouTube Thumbnails', path: '/youtube-thumbnails' },
  { label: 'About Me', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export function Footer({ settings, onNavigate }: FooterProps) {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  const socialItems = [
    {
      label: 'Email',
      href: settings.socialLinks.email ? `mailto:${settings.socialLinks.email}` : '',
    },
    {
      label: 'WhatsApp',
      href: buildWhatsappUrl(settings.socialLinks.whatsapp),
    },
    {
      label: 'Instagram',
      href: sanitizeExternalUrl(settings.socialLinks.instagram),
    },
    {
      label: 'YouTube',
      href: sanitizeExternalUrl(settings.socialLinks.youtube),
    },
    {
      label: 'LinkedIn',
      href: sanitizeExternalUrl(settings.socialLinks.linkedin),
    },
  ].filter((item) => Boolean(item.href));

  return (
    <footer className="border-t border-white/[0.08] bg-[#0B0B0F] mt-24">
      <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <a
              href="/"
              onClick={(e) => handleNav(e, '/')}
              className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-lg"
            >
              <BrandMark name={settings.ownerName} />
            </a>
            <p className="text-sm leading-relaxed text-zinc-400 max-w-sm">
              {settings.profession}. {settings.location}.
            </p>
            {socialItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-zinc-400">
                {socialItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.label === 'Email' ? undefined : '_blank'}
                    rel={item.label === 'Email' ? undefined : 'noopener noreferrer'}
                    className="hover:text-white transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-7">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-6 text-sm">
              {SECTION_LINKS.map((link) => (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => handleNav(e, link.path)}
                  className="text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-zinc-500">
          <p>
            © {new Date().getFullYear()} {settings.ownerName}. All rights reserved.
          </p>
          <a
            href="/admin"
            onClick={(e) => handleNav(e, '/admin')}
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Admin Dashboard
          </a>
        </div>
      </div>
    </footer>
  );
}
