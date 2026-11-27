import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { SiteSettings } from '../../types';
import { saveSiteSettings } from '../../services/portfolioStore';

interface AdminSitePanelProps {
  settings: SiteSettings;
}

export function AdminSitePanel({ settings }: AdminSitePanelProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleAddCategory = () => {
    const clean = newCategory.trim();
    if (!clean || form.categories.includes(clean)) return;
    setForm((p) => ({ ...p, categories: [...p.categories, clean].slice(0, 30) }));
    setNewCategory('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      await saveSiteSettings(form);
      setSavedMsg('Homepage copy, categories, and contact links updated live.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Homepage, Categories & Contact Links
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Control all public hero text, portfolio categories, and social/contact buttons without
            editing code.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7C3AED] transition-colors disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving…' : 'Save Changes'}</span>
        </button>
      </div>

      {savedMsg && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {savedMsg}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {errorMsg}
        </p>
      )}

      {/* Homepage Hero Content */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">Homepage Hero Copy</h3>
        <div>
          <label htmlFor="site-hero-heading" className="block text-xs font-medium text-zinc-300">
            Main Heading
          </label>
          <input
            id="site-hero-heading"
            type="text"
            value={form.heroHeading}
            onChange={(e) => setForm((p) => ({ ...p, heroHeading: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="site-hero-subtitle" className="block text-xs font-medium text-zinc-300">
            Subtitle
          </label>
          <input
            id="site-hero-subtitle"
            type="text"
            value={form.heroSubtitle}
            onChange={(e) => setForm((p) => ({ ...p, heroSubtitle: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="site-short-intro" className="block text-xs font-medium text-zinc-300">
            Short Professional Introduction
          </label>
          <textarea
            id="site-short-intro"
            rows={3}
            value={form.shortIntro}
            onChange={(e) => setForm((p) => ({ ...p, shortIntro: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>
      </div>

      {/* Contact & Social Links */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">
          Contact & Social Media Links
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="social-whatsapp" className="block text-xs font-medium text-zinc-300">
              WhatsApp (Phone with country code or wa.me URL)
            </label>
            <input
              id="social-whatsapp"
              type="text"
              value={form.socialLinks.whatsapp}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  socialLinks: { ...p.socialLinks, whatsapp: e.target.value },
                }))
              }
              placeholder="+91 98765 43210 or https://wa.me/..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="social-email" className="block text-xs font-medium text-zinc-300">
              Public Contact Email
            </label>
            <input
              id="social-email"
              type="email"
              value={form.socialLinks.email}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  socialLinks: { ...p.socialLinks, email: e.target.value },
                }))
              }
              placeholder="ambujsrivastava920@gmail.com"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="social-instagram" className="block text-xs font-medium text-zinc-300">
              Instagram URL
            </label>
            <input
              id="social-instagram"
              type="url"
              value={form.socialLinks.instagram}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  socialLinks: { ...p.socialLinks, instagram: e.target.value },
                }))
              }
              placeholder="https://instagram.com/yourhandle"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="social-youtube" className="block text-xs font-medium text-zinc-300">
              YouTube URL
            </label>
            <input
              id="social-youtube"
              type="url"
              value={form.socialLinks.youtube}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  socialLinks: { ...p.socialLinks, youtube: e.target.value },
                }))
              }
              placeholder="https://youtube.com/@yourchannel"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="social-linkedin" className="block text-xs font-medium text-zinc-300">
              LinkedIn URL
            </label>
            <input
              id="social-linkedin"
              type="url"
              value={form.socialLinks.linkedin}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  socialLinks: { ...p.socialLinks, linkedin: e.target.value },
                }))
              }
              placeholder="https://linkedin.com/in/yourprofile"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Portfolio Categories */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">Portfolio Categories</h3>
        <div className="flex gap-2 max-w-md">
          <label htmlFor="new-category-input" className="sr-only">
            Add new category
          </label>
          <input
            id="new-category-input"
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCategory();
              }
            }}
            placeholder="Add new category…"
            className="flex-1 rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddCategory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/5"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {form.categories.map((cat) => (
            <div
              key={cat}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-zinc-200"
            >
              <span className="truncate">{cat}</span>
              <button
                type="button"
                aria-label={`Remove category ${cat}`}
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    categories: p.categories.filter((c) => c !== cat),
                  }))
                }
                className="text-zinc-500 hover:text-red-400 p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
