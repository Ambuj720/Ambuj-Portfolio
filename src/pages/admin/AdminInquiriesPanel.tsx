import { useState } from 'react';
import { Archive, Check, Mail, Trash2 } from 'lucide-react';
import { Inquiry, InquiryStatus } from '../../types';
import { deleteInquiryById, updateInquiryStatus } from '../../services/portfolioStore';
import { ConfirmModal } from '../../components/ConfirmModal';

interface AdminInquiriesPanelProps {
  inquiries: Inquiry[];
}

export function AdminInquiriesPanel({ inquiries }: AdminInquiriesPanelProps) {
  const [filter, setFilter] = useState<'all' | InquiryStatus>('all');
  const [deleteTarget, setDeleteTarget] = useState<Inquiry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const visible = inquiries.filter((inq) => (filter === 'all' ? true : inq.status === filter));

  const handleStatusChange = async (id: string, status: InquiryStatus) => {
    await updateInquiryStatus(id, status);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInquiryById(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Client Inquiries</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Private messages submitted through your public Contact form.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'new', 'read', 'archived'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === status
                  ? 'bg-white text-[#0B0B0F]'
                  : 'border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-12 text-center text-sm text-zinc-400">
          No inquiries in this view yet.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((inq) => (
            <div
              key={inq.id}
              className="rounded-xl border border-white/[0.08] bg-[#13131A] p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span
                      className={
                        inq.status === 'new'
                          ? 'text-[#A78BFA] font-medium'
                          : inq.status === 'read'
                          ? 'text-emerald-400'
                          : 'text-zinc-500'
                      }
                    >
                      {inq.status === 'new'
                        ? 'New Inquiry'
                        : inq.status === 'read'
                        ? 'Read'
                        : 'Archived'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{inq.projectType}</span>
                    {inq.budgetOrTimeline && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{inq.budgetOrTimeline}</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-white">
                    {inq.senderName}{' '}
                    <span className="text-xs font-normal text-zinc-400">({inq.senderEmail})</span>
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={`mailto:${inq.senderEmail}?subject=${encodeURIComponent(
                      `Re: ${inq.projectType} inquiry`
                    )}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7C3AED]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Reply</span>
                  </a>
                  {inq.status !== 'read' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(inq.id, 'read')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}
                  {inq.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(inq.id, 'archived')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/5"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      <span>Archive</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(inq)}
                    aria-label={`Delete inquiry from ${inq.senderName}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-zinc-300 whitespace-pre-line border-t border-white/[0.06] pt-3">
                {inq.message}
              </p>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete inquiry from ${deleteTarget?.senderName || ''}?`}
        description="This permanently deletes this message from your Firestore inquiries collection."
        confirmLabel="Delete Inquiry"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
