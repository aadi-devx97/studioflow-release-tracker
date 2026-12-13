import { Check, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CoverMark, DueBadge, StatusBadge } from '../../components/ui';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import {
  ALL_CHANNELS,
  type DistributionChannel,
  MEDIUM_LABELS,
  type Release,
  type ReleaseMedium,
  type ReleaseStatus,
  STATUS_LABELS,
  STATUS_ORDER,
  type UpdateReleaseInput,
} from '../../types/release';
import {
  createUniqueId,
  formatShortDate,
  getDeliverableStats,
  isValidCalendarDate,
} from '../../utils/releaseUtils';

interface ReleaseDrawerProps {
  release: Release;
  onClose: () => void;
  onUpdate: (id: string, patch: UpdateReleaseInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function parseTools(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ReleaseDrawer({
  release,
  onClose,
  onUpdate,
  onDelete,
}: ReleaseDrawerProps) {
  const [titleDraft, setTitleDraft] = useState(release.title);
  const [leadDraft, setLeadDraft] = useState(release.lead);
  const [notesDraft, setNotesDraft] = useState(release.notes);
  const [toolsDraft, setToolsDraft] = useState(release.aiTools.join(', '));
  const [dateDraft, setDateDraft] = useState(release.targetDate);
  const [newDeliverable, setNewDeliverable] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [dateHint, setDateHint] = useState<string | null>(null);
  const [pendingDeliverableWarn, setPendingDeliverableWarn] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingOnClose, setIsSavingOnClose] = useState(false);

  const drawerRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const confirmDeleteBtnRef = useRef<HTMLButtonElement>(null);

  // Move focus to the destructive action so keyboard users can confirm or cancel.
  useEffect(() => {
    if (confirmDelete) {
      confirmDeleteBtnRef.current?.focus();
    }
  }, [confirmDelete]);

  const hasUnsavedDrafts =
    titleDraft.trim() !== release.title ||
    leadDraft.trim() !== release.lead ||
    notesDraft !== release.notes ||
    parseTools(toolsDraft).join(', ') !== release.aiTools.join(', ') ||
    (isValidCalendarDate(dateDraft) && dateDraft !== release.targetDate);

  const applyUpdate = useCallback(
    async (patch: UpdateReleaseInput): Promise<boolean> => {
      setDrawerError(null);
      try {
        await onUpdate(release.id, patch);
        return true;
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to save changes to storage.';
        setDrawerError(message);
        return false;
      }
    },
    [onUpdate, release.id],
  );

  const attemptClose = useCallback(async () => {
    if (isDeleting || isSavingOnClose) return;

    const trimmedTitle = titleDraft.trim();
    if (!trimmedTitle) {
      setDrawerError('Release title cannot be empty.');
      titleInputRef.current?.focus();
      return;
    }

    if (newDeliverable.trim().length > 0 && !pendingDeliverableWarn) {
      setPendingDeliverableWarn(true);
      setDrawerError(
        'You have an unadded deliverable typed below. Click Add to save it, or press Escape / Close again to discard it.',
      );
      return;
    }

    const patch: UpdateReleaseInput = {};
    if (trimmedTitle !== release.title) {
      patch.title = trimmedTitle;
    }
    const trimmedLead = leadDraft.trim();
    if (trimmedLead !== release.lead) {
      patch.lead = trimmedLead;
    }
    const parsedTools = parseTools(toolsDraft);
    if (parsedTools.join(', ') !== release.aiTools.join(', ')) {
      patch.aiTools = parsedTools;
    }
    if (notesDraft !== release.notes) {
      patch.notes = notesDraft;
    }
    if (isValidCalendarDate(dateDraft) && dateDraft !== release.targetDate) {
      patch.targetDate = dateDraft;
    }

    if (Object.keys(patch).length > 0) {
      setIsSavingOnClose(true);
      const saved = await applyUpdate(patch);
      setIsSavingOnClose(false);
      if (!saved) {
        return;
      }
    }

    onClose();
  }, [
    applyUpdate,
    dateDraft,
    isDeleting,
    isSavingOnClose,
    leadDraft,
    newDeliverable,
    notesDraft,
    onClose,
    pendingDeliverableWarn,
    release.aiTools,
    release.lead,
    release.notes,
    release.targetDate,
    release.title,
    titleDraft,
    toolsDraft,
  ]);

  useDialogA11y({
    isOpen: true,
    containerRef: drawerRef,
    initialFocusRef: closeBtnRef,
    onEscape: () => {
      if (confirmDelete) {
        setConfirmDelete(false);
        return;
      }
      void attemptClose();
    },
  });

  const { completed, total, percent, hasDeliverables } = getDeliverableStats(
    release.deliverables,
    release.status,
  );

  const handleToggleChannel = (channel: DistributionChannel) => {
    const exists = release.channels.includes(channel);
    const nextChannels = exists
      ? release.channels.filter((c) => c !== channel)
      : [...release.channels, channel];
    void applyUpdate({ channels: nextChannels });
  };

  const handleToggleDeliverable = (deliverableId: string) => {
    const next = release.deliverables.map((d) =>
      d.id === deliverableId ? { ...d, completed: !d.completed } : d,
    );
    void applyUpdate({ deliverables: next });
  };

  const handleAddDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newDeliverable.trim();
    if (!label) return;
    const next = [
      ...release.deliverables,
      { id: createUniqueId('del'), label, completed: false },
    ];
    const ok = await applyUpdate({ deliverables: next });
    if (ok) {
      setNewDeliverable('');
      setPendingDeliverableWarn(false);
    }
  };

  const handleRemoveDeliverable = (deliverableId: string) => {
    const next = release.deliverables.filter((d) => d.id !== deliverableId);
    void applyUpdate({ deliverables: next });
  };

  const commitTitle = () => {
    if (isDeleting) return;
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setDrawerError('Release title cannot be empty.');
      setTitleDraft(release.title);
      return;
    }
    if (trimmed !== release.title) {
      void applyUpdate({ title: trimmed });
    }
  };

  const commitLead = () => {
    if (isDeleting) return;
    const trimmed = leadDraft.trim();
    if (trimmed !== release.lead) {
      void applyUpdate({ lead: trimmed });
    }
  };

  const commitTools = () => {
    if (isDeleting) return;
    const parsed = parseTools(toolsDraft);
    if (parsed.join(', ') !== release.aiTools.join(', ')) {
      void applyUpdate({ aiTools: parsed });
    }
  };

  const commitNotes = () => {
    if (isDeleting) return;
    if (notesDraft !== release.notes) {
      void applyUpdate({ notes: notesDraft });
    }
  };

  const handleDateChange = (value: string) => {
    setDateDraft(value);
    if (!value) {
      setDateHint('Select a target date (cleared value is not saved).');
      return;
    }
    if (!isValidCalendarDate(value)) {
      setDateHint('Enter a valid calendar date.');
      return;
    }
    setDateHint(null);
    if (value !== release.targetDate) {
      void applyUpdate({ targetDate: value });
    }
  };

  const handleDateBlur = () => {
    if (!isValidCalendarDate(dateDraft)) {
      setDateDraft(release.targetDate);
      setDateHint(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    setDrawerError(null);
    try {
      await onDelete(release.id);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to delete release.';
      setDrawerError(message);
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={() => void attemptClose()}
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px] transition-opacity"
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Release details for ${release.title}`}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl focus:outline-none sm:max-w-lg"
      >
        {/* Sticky Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <CoverMark variant={release.coverVariant} medium={release.medium} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
                  {release.catalogCode}
                </span>
                <StatusBadge status={release.status} compact />
                {hasUnsavedDrafts && (
                  <span className="font-mono text-[10px] text-[var(--accent-text)]">
                    · Unsaved
                  </span>
                )}
              </div>
              <input
                ref={titleInputRef}
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                aria-label="Release title"
                className="mt-1 w-full rounded bg-transparent text-base font-semibold tracking-tight text-[var(--text-primary)] focus:bg-[var(--bg-canvas)] focus:px-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              />
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => void attemptClose()}
            disabled={isDeleting || isSavingOnClose}
            aria-label="Close details"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:outline-none disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Inline Error / Unsaved Notice */}
        {drawerError && (
          <div
            role="alert"
            className="mx-5 mt-4 flex items-start justify-between gap-2 rounded-lg border border-[#E8C4B9] bg-[#F7E3DD] px-3 py-2 text-xs text-[#A33B20] dark:border-[#4D2D24] dark:bg-[#341E18] dark:text-[#F29C85]"
          >
            <span>{drawerError}</span>
            <button
              type="button"
              onClick={() => setDrawerError(null)}
              className="shrink-0 font-semibold underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Production Stage Selector */}
          <div>
            <span
              id="drawer-stage-label"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Production Stage
            </span>
            <div
              role="group"
              aria-labelledby="drawer-stage-label"
              className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3"
            >
              {STATUS_ORDER.map((stage) => {
                const active = release.status === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void applyUpdate({ status: stage as ReleaseStatus })}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {STATUS_LABELS[stage]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Metadata Grid */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="drawer-medium"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Format
              </label>
              <select
                id="drawer-medium"
                value={release.medium}
                onChange={(e) =>
                  void applyUpdate({ medium: e.target.value as ReleaseMedium })
                }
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
              <div className="flex items-center justify-between">
                <label
                  htmlFor="drawer-date"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  Target Date
                </label>
                <DueBadge targetDate={release.targetDate} status={release.status} />
              </div>
              <input
                id="drawer-date"
                type="date"
                value={dateDraft}
                onChange={(e) => handleDateChange(e.target.value)}
                onBlur={handleDateBlur}
                aria-invalid={dateHint !== null}
                aria-describedby={dateHint ? 'drawer-date-hint' : undefined}
                className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {dateHint && (
                <p id="drawer-date-hint" className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {dateHint}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="drawer-lead"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Creative Lead
              </label>
              <input
                id="drawer-lead"
                type="text"
                value={leadDraft}
                onChange={(e) => setLeadDraft(e.target.value)}
                onBlur={commitLead}
                className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="drawer-tools"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                AI Stack (comma separated)
              </label>
              <input
                id="drawer-tools"
                type="text"
                value={toolsDraft}
                onChange={(e) => setToolsDraft(e.target.value)}
                onBlur={commitTools}
                placeholder="Runway Gen-4, Suno, ElevenLabs"
                className="mt-1.5 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          {/* Distribution Channels */}
          <div>
            <span
              id="drawer-channels-label"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Distribution Channels
            </span>
            <div
              role="group"
              aria-labelledby="drawer-channels-label"
              className="mt-2 flex flex-wrap gap-1.5"
            >
              {ALL_CHANNELS.map((channel) => {
                const selected = release.channels.includes(channel);
                return (
                  <button
                    key={channel}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleChannel(channel)}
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

          {/* Deliverables Checklist */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Pre-Release Deliverables
              </span>
              <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                {hasDeliverables ? `${completed}/${total} (${percent}%)` : 'No checklist'}
              </span>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  (hasDeliverables && percent === 100) || release.status === 'released'
                    ? 'bg-[#467A51] dark:bg-[#8CC096]'
                    : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${percent}%` }}
              />
            </div>

            <ul className="mt-3 space-y-1.5">
              {release.deliverables.map((item) => (
                <li
                  key={item.id}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleDeliverable(item.id)}
                    className="flex flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        item.completed
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                          : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      {item.completed && <Check className="h-3 w-3" />}
                    </span>
                    <span
                      className={`text-xs ${
                        item.completed
                          ? 'text-[var(--text-muted)] line-through'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveDeliverable(item.id)}
                    aria-label={`Remove ${item.label}`}
                    className="text-[var(--text-muted)] opacity-60 hover:text-[var(--text-primary)] hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={(e) => void handleAddDeliverable(e)} className="mt-2 flex gap-2">
              <input
                type="text"
                value={newDeliverable}
                onChange={(e) => {
                  setNewDeliverable(e.target.value);
                  if (pendingDeliverableWarn) setPendingDeliverableWarn(false);
                }}
                placeholder="Add deliverable milestone..."
                className="h-8 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>

          {/* Studio Notes */}
          <div>
            <label
              htmlFor="drawer-notes"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Production Notes
            </label>
            <textarea
              id="drawer-notes"
              rows={4}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={commitNotes}
              placeholder="Mastering notes, prompt references, festival deadlines..."
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Target: {formatShortDate(release.targetDate)}
          </span>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[#C86A54] hover:text-[#A33B20] dark:hover:text-[#F29C85]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Release
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={isDeleting}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                ref={confirmDeleteBtnRef}
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={isDeleting}
                className="rounded-lg bg-[#B03E26] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#96321D] disabled:opacity-60"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
