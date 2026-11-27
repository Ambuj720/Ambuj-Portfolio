import { useState } from 'react';
import {
  CheckCircle2,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Send,
  Youtube,
  ExternalLink,
} from 'lucide-react';
import { SiteSettings } from '../types';
import {
  buildWhatsappUrl,
  sanitizeExternalUrl,
  validateInquiryForm,
} from '../utils/portfolioLogic';
import { submitContactInquiry } from '../services/portfolioStore';

interface ContactPageProps {
  settings: SiteSettings;
  isAdmin?: boolean;
}

export function ContactPage({ settings, isAdmin = false }: ContactPageProps) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [projectType, setProjectType] = useState(settings.categories[0] || 'Graphic Design');
  const [budgetOrTimeline, setBudgetOrTimeline] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const emptyChannelLabel = isAdmin ? 'Configure in Admin Dashboard' : 'Available upon inquiry';

  const channels = [
    {
      name: 'WhatsApp',
      handle: settings.socialLinks.whatsapp || emptyChannelLabel,
      href: buildWhatsappUrl(settings.socialLinks.whatsapp),
      icon: MessageCircle,
      accent: 'text-emerald-400',
    },
    {
      name: 'Email',
      handle: settings.socialLinks.email || emptyChannelLabel,
      href: settings.socialLinks.email ? `mailto:${settings.socialLinks.email}` : '',
      icon: Mail,
      accent: 'text-[#A78BFA]',
    },
    {
      name: 'Instagram',
      handle: settings.socialLinks.instagram ? 'Visit Instagram Profile' : emptyChannelLabel,
      href: sanitizeExternalUrl(settings.socialLinks.instagram),
      icon: Instagram,
      accent: 'text-pink-400',
    },
    {
      name: 'YouTube',
      handle: settings.socialLinks.youtube ? 'Visit YouTube Channel' : emptyChannelLabel,
      href: sanitizeExternalUrl(settings.socialLinks.youtube),
      icon: Youtube,
      accent: 'text-red-400',
    },
    {
      name: 'LinkedIn',
      handle: settings.socialLinks.linkedin ? 'Connect on LinkedIn' : emptyChannelLabel,
      href: sanitizeExternalUrl(settings.socialLinks.linkedin),
      icon: Linkedin,
      accent: 'text-[#60A5FA]',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateInquiryForm({
      senderName,
      senderEmail,
      projectType,
      budgetOrTimeline,
      message,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await submitContactInquiry({
        senderName,
        senderEmail,
        projectType,
        budgetOrTimeline,
        message,
      });
      setSubmitted(true);
      setSenderName('');
      setSenderEmail('');
      setBudgetOrTimeline('');
      setMessage('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? 'Could not send your message right now. Please try again or reach out via Email directly.'
          : 'Unable to submit inquiry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1140px] px-5 sm:px-8 pt-12 pb-20">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#A78BFA]">Get in Touch</p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
          Contact {settings.ownerName}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-zinc-400">
          Share your project details, timeline, or creative brief below, or connect directly on any
          of my active channels.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Direct Contact Channels */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-white mb-4">Direct Channels</h2>
          {channels.map((channel) => {
            const Icon = channel.icon;
            const configured = Boolean(channel.href);
            if (configured) {
              return (
                <a
                  key={channel.name}
                  href={channel.href}
                  target={channel.name === 'Email' ? undefined : '_blank'}
                  rel={channel.name === 'Email' ? undefined : 'noopener noreferrer'}
                  className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-4 transition-colors hover:border-white/20 hover:bg-[#171721] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0B0B0F]">
                      <Icon className={`h-5 w-5 ${channel.accent}`} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{channel.name}</p>
                      <p className="text-xs text-zinc-400 truncate">{channel.handle}</p>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-zinc-500" />
                </a>
              );
            }

            return (
              <div
                key={channel.name}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#13131A]/50 p-4 opacity-70"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-[#0B0B0F]">
                    <Icon className={`h-5 w-5 ${channel.accent}`} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-200">{channel.name}</p>
                    <p className="text-xs text-zinc-500 truncate">{channel.handle}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#13131A] p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold text-white">Send a Project Inquiry</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Messages are delivered directly to {settings.ownerName}&apos;s private inbox.
          </p>

          {submitted ? (
            <div
              data-testid="contact-success-state"
              className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-3"
            >
              <div className="flex items-center gap-2.5 text-emerald-300 font-semibold">
                <CheckCircle2 className="h-5 w-5" />
                <span>Message Sent</span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">
                Thank you for reaching out. Your inquiry has been received and {settings.ownerName}{' '}
                will get back to you soon.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 inline-flex rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/5"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-zinc-300">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Rohan Mehta"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#8B5CF6] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                  />
                  {errors.senderName && (
                    <p className="mt-1.5 text-xs text-red-400">{errors.senderName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-300">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#8B5CF6] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                  />
                  {errors.senderEmail && (
                    <p className="mt-1.5 text-xs text-red-400">{errors.senderEmail}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="contact-project-type"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Project Type
                  </label>
                  <select
                    id="contact-project-type"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                  >
                    {settings.categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="Full-Time / Retainer Inquiry">
                      Full-Time / Retainer Inquiry
                    </option>
                    <option value="Other Creative Project">Other Creative Project</option>
                  </select>
                  {errors.projectType && (
                    <p className="mt-1.5 text-xs text-red-400">{errors.projectType}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-timeline"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Timeline or Budget (Optional)
                  </label>
                  <input
                    id="contact-timeline"
                    type="text"
                    value={budgetOrTimeline}
                    onChange={(e) => setBudgetOrTimeline(e.target.value)}
                    placeholder="e.g. 2 weeks / Ongoing monthly"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#8B5CF6] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-300">
                  Project Details
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me about your brand, channel, visual style, or video editing goals..."
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#8B5CF6] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.message}</p>
                )}
              </div>

              {submitError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Sending Message…' : 'Send Message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
