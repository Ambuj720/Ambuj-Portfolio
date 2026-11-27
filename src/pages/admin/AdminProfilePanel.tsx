import { useEffect, useRef, useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { AdminDriveConfig, SiteSettings } from '../../types';
import { saveSiteSettings } from '../../services/portfolioStore';
import { setDriveFileVisibility, uploadDriveFileWithProgress } from '../../services/driveApi';
import { resolveDriveImageUrl } from '../../utils/portfolioLogic';
import { MediaFrame } from '../../components/MediaFrame';

interface AdminProfilePanelProps {
  settings: SiteSettings;
  driveToken: string | null;
  driveConfig: AdminDriveConfig | null;
}

export function AdminProfilePanel({
  settings,
  driveToken,
  driveConfig,
}: AdminProfilePanelProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [skillsText, setSkillsText] = useState(settings.skills.join('\n'));
  const [softwareText, setSoftwareText] = useState(settings.software.join('\n'));
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(settings);
    setSkillsText(settings.skills.join('\n'));
    setSoftwareText(settings.software.join('\n'));
  }, [settings]);

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!driveToken) {
      setErrorMsg('Connect Google Drive first in the Media Library tab to upload your profile photo.');
      return;
    }
    setUploadingAvatar(true);
    setErrorMsg('');
    try {
      const folderId =
        driveConfig?.subfolders?.['Profile Images'] || driveConfig?.rootFolderId || '';
      const uploaded = await uploadDriveFileWithProgress(driveToken, file, folderId);
      await setDriveFileVisibility(driveToken, uploaded.id, true);
      const publicUrl = resolveDriveImageUrl(uploaded.id);
      setForm((prev) => ({
        ...prev,
        profileDriveFileId: uploaded.id,
        profileImageUrl: publicUrl,
      }));
      setSavedMsg('Profile photo uploaded to Google Drive. Click "Save Profile" to publish.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Profile image upload failed.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      const nextSettings: SiteSettings = {
        ...form,
        skills: skillsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 30),
        software: softwareText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 30),
      };
      await saveSiteSettings(nextSettings);
      setSavedMsg('Personal profile & About Me page updated live across your public website.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Profile & About Me</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Enter your real bio, profile photo, skills, software, services, experience, education,
            and achievements.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7C3AED] transition-colors disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving…' : 'Save Profile'}</span>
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

      {/* Identity & Avatar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-white/[0.08] bg-[#13131A] p-6">
        <div className="lg:col-span-4 space-y-3">
          <p className="text-xs font-semibold text-white">Profile Photograph</p>
          <div className="aspect-[3/4] max-w-[240px] rounded-xl overflow-hidden border border-white/10">
            <MediaFrame
              url={form.profileImageUrl}
              driveFileId={form.profileDriveFileId}
              mediaType="image"
              alt={form.ownerName}
              privateAccessToken={driveToken}
              className="h-full w-full"
              imgClassName="h-full w-full object-cover object-top"
            />
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              void handleAvatarUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            disabled={uploadingAvatar}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/5"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{uploadingAvatar ? 'Uploading…' : 'Upload New Photo to Drive'}</span>
          </button>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-zinc-300">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm((p) => ({ ...p, ownerName: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-title" className="block text-xs font-medium text-zinc-300">
                Professional Title
              </label>
              <input
                id="prof-title"
                type="text"
                value={form.profession}
                onChange={(e) => setForm((p) => ({ ...p, profession: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-location" className="block text-xs font-medium text-zinc-300">
                Location
              </label>
              <input
                id="prof-location"
                type="text"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-avail" className="block text-xs font-medium text-zinc-300">
                Availability Note
              </label>
              <input
                id="prof-avail"
                type="text"
                value={form.availabilityNote}
                onChange={(e) => setForm((p) => ({ ...p, availabilityNote: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs font-medium text-zinc-300">
              Full Professional Introduction (About Me Page)
            </label>
            <textarea
              id="prof-bio"
              rows={5}
              value={form.aboutBio}
              onChange={(e) => setForm((p) => ({ ...p, aboutBio: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Skills & Software */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6">
          <label htmlFor="prof-skills" className="block font-display text-base font-semibold text-white">
            Skills (one per line)
          </label>
          <textarea
            id="prof-skills"
            rows={7}
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="mt-3 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6">
          <label htmlFor="prof-software" className="block font-display text-base font-semibold text-white">
            Software Knowledge (one per line)
          </label>
          <textarea
            id="prof-software"
            rows={7}
            value={softwareText}
            onChange={(e) => setSoftwareText(e.target.value)}
            className="mt-3 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>
      </div>

      {/* Services */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-white">Creative Services</h3>
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                services: [
                  ...p.services,
                  { title: '', description: '', category: p.categories[0] || 'Graphic Design' },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Service</span>
          </button>
        </div>

        <div className="space-y-4">
          {form.services.map((svc, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-white/[0.08] bg-[#0B0B0F] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={svc.title}
                  placeholder="Service Title"
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      services: p.services.map((item, i) =>
                        i === idx ? { ...item, title: e.target.value } : item
                      ),
                    }))
                  }
                  className="rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={svc.category}
                    placeholder="Category"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        services: p.services.map((item, i) =>
                          i === idx ? { ...item, category: e.target.value } : item
                        ),
                      }))
                    }
                    className="flex-1 rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                  />
                  <button
                    type="button"
                    aria-label={`Remove service ${idx + 1}`}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        services: p.services.filter((_, i) => i !== idx),
                      }))
                    }
                    className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <textarea
                rows={2}
                value={svc.description}
                placeholder="Describe this service…"
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    services: p.services.map((item, i) =>
                      i === idx ? { ...item, description: e.target.value } : item
                    ),
                  }))
                }
                className="w-full rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Experience */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Work Experience</h3>
            <p className="text-xs text-zinc-400">Add your actual freelance, studio, or agency roles.</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                experience: [
                  ...p.experience,
                  { role: '', organization: '', period: '', description: '' },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Experience</span>
          </button>
        </div>

        {form.experience.length === 0 ? (
          <p className="text-xs text-zinc-500">No work experience entries yet.</p>
        ) : (
          <div className="space-y-4">
            {form.experience.map((exp, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/[0.08] bg-[#0B0B0F] p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={exp.role}
                    placeholder="Role / Title"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        experience: p.experience.map((item, i) =>
                          i === idx ? { ...item, role: e.target.value } : item
                        ),
                      }))
                    }
                    className="rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={exp.organization}
                    placeholder="Client / Organization"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        experience: p.experience.map((item, i) =>
                          i === idx ? { ...item, organization: e.target.value } : item
                        ),
                      }))
                    }
                    className="rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={exp.period}
                      placeholder="e.g. 2024 – Present"
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.map((item, i) =>
                            i === idx ? { ...item, period: e.target.value } : item
                          ),
                        }))
                      }
                      className="flex-1 rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      aria-label={`Remove experience ${idx + 1}`}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={exp.description}
                  placeholder="Key responsibilities or creative deliverables…"
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      experience: p.experience.map((item, i) =>
                        i === idx ? { ...item, description: e.target.value } : item
                      ),
                    }))
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Education & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">Education</h3>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  education: [
                    ...p.education,
                    { degree: '', institution: '', period: '', details: '' },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
          {form.education.length === 0 ? (
            <p className="text-xs text-zinc-500">No education entries added yet.</p>
          ) : (
            <div className="space-y-3">
              {form.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/[0.08] bg-[#0B0B0F] p-4 space-y-2.5"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={edu.degree}
                      placeholder="Degree or Course"
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.map((item, i) =>
                            i === idx ? { ...item, degree: e.target.value } : item
                          ),
                        }))
                      }
                      className="flex-1 rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      aria-label={`Remove education ${idx + 1}`}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={edu.institution}
                      placeholder="Institution"
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.map((item, i) =>
                            i === idx ? { ...item, institution: e.target.value } : item
                          ),
                        }))
                      }
                      className="rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      value={edu.period}
                      placeholder="Years"
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.map((item, i) =>
                            i === idx ? { ...item, period: e.target.value } : item
                          ),
                        }))
                      }
                      className="rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">Achievements</h3>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  achievements: [...p.achievements, { title: '', year: '', description: '' }],
                }))
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
          {form.achievements.length === 0 ? (
            <p className="text-xs text-zinc-500">No achievements added yet.</p>
          ) : (
            <div className="space-y-3">
              {form.achievements.map((ach, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/[0.08] bg-[#0B0B0F] p-4 space-y-2.5"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ach.title}
                      placeholder="Achievement / Award Title"
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          achievements: p.achievements.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          ),
                        }))
                      }
                      className="flex-1 rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      value={ach.year}
                      placeholder="Year"
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          achievements: p.achievements.map((item, i) =>
                            i === idx ? { ...item, year: e.target.value } : item
                          ),
                        }))
                      }
                      className="w-24 rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      aria-label={`Remove achievement ${idx + 1}`}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          achievements: p.achievements.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={ach.description}
                    placeholder="Short description"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        achievements: p.achievements.map((item, i) =>
                          i === idx ? { ...item, description: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#13131A] px-3 py-2 text-sm text-white"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
