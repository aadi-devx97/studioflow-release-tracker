import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ALL_CHANNELS,
  type CreateReleaseInput,
  DEFAULT_DELIVERABLES_BY_MEDIUM,
  type DistributionChannel,
  MEDIUM_LABELS,
  type ReleaseMedium,
  type ReleaseStatus,
  STATUS_LABELS,
  STATUS_ORDER,
} from '../../types/release';

interface CreateReleaseModalProps {
  existingCount: number;
  onClose: () => void;
  onCreate: (input: CreateReleaseInput) => Promise<void>;
}

function defaultTargetDateISO(): string {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CreateReleaseModal({
  existingCount,
  onClose,
  onCreate,
}: CreateReleaseModalProps) {
  const [title, setTitle] = useState('');
  const [medium, setMedium] = useState<ReleaseMedium>('film');
  const [status, setStatus] = useState<ReleaseStatus>('concept');
  const [lead, setLead] = useState('');
  const [targetDate, setTargetDate] = useState(defaultTargetDateISO);
  const [channels, setChannels] = useState<DistributionChannel[]>(['YouTube']);
  const [toolsText, setToolsText] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toggleChannel = (channel: DistributionChannel) => {
    setChannels((prev) =>
      prev.includes(channel) ? prev.filter((c) => c !== channel) : [...prev, channel],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a release title.');
      return;
    }
    if (!targetDate) {
      setError('Please select a target release date.');
      return;
    }

    const defaultLabels = DEFAULT_DELIVERABLES_BY_MEDIUM[medium];
    const deliverables = defaultLabels.map((label, idx) => ({
      id: `del-${Date.now().toString(36)}-${idx}`,
      label,
      completed: status === 'released',
    }));

    const aiTools = toolsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await onCreate({
      title: title.trim(),
      medium,
      status,
      lead: lead.trim() || 'Studio Team',
      targetDate,
      channels,
      aiTools,
      deliverables,
      coverVariant: existingCount % 6,
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-release-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2
              id="create-release-title"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              New Studio Release
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Standard milestones will be pre-populated for the selected format.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <div className="rounded-lg border border-[#E8C4B9] bg-[#F7E3DD] px-3 py-2 text-xs text-[#A33B20] dark:border-[#4D2D24] dark:bg-[#341E18] dark:text-[#F29C85]">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="new-title"
              className="block text-xs font-medium text-[var(--text-primary)]"
            >
              Release Title *
            </label>
            <input
              id="new-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Neon Monolith, Velvet Static (EP)"
              className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-medium"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Format
              </label>
              <select
                id="new-medium"
                value={medium}
                onChange={(e) => setMedium(e.target.value as ReleaseMedium)}
                className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {(Object.keys(MEDIUM_LABELS) as ReleaseMedium[]).map((m) => (
                  <option key={m} value={m}>
                    {MEDIUM_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-status"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Initial Stage
              </label>
              <select
                id="new-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ReleaseStatus)}
                className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-lead"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Creative Lead
              </label>
              <input
                id="new-lead"
                type="text"
                value={lead}
                onChange={(e) => setLead(e.target.value)}
                placeholder="e.g. Mira Solis"
                className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-date"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Target Date *
              </label>
              <input
                id="new-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-primary)]">
              Distribution Channels
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ALL_CHANNELS.map((channel) => {
                const selected = channels.includes(channel);
                return (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => toggleChannel(channel)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-surface)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {channel}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="new-tools"
              className="block text-xs font-medium text-[var(--text-primary)]"
            >
              AI Toolchain
            </label>
            <input
              id="new-tools"
              type="text"
              value={toolsText}
              onChange={(e) => setToolsText(e.target.value)}
              placeholder="Runway Gen-4, Suno Studio, ElevenLabs"
              className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-notes"
              className="block text-xs font-medium text-[var(--text-primary)]"
            >
              Production Notes
            </label>
            <textarea
              id="new-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Brief creative direction or release notes..."
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">
              Starter Deliverables ({DEFAULT_DELIVERABLES_BY_MEDIUM[medium].length}):
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {DEFAULT_DELIVERABLES_BY_MEDIUM[medium].join(' · ')}
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-[var(--border-subtle)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Create Release
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
