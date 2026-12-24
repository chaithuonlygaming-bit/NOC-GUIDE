import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Plus, Trash2 } from 'lucide-react';
import { QuickLink, TaskItem, ThemeConfig } from '../types';
import { getDomainLabel, getSurfaceClasses, normalizeUrl } from '../utils/storage';

interface NotesViewProps {
  config: ThemeConfig;
  notes: string;
  tasks: TaskItem[];
  links: QuickLink[];
  onUpdateNotes: (notes: string) => void;
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: () => void;
  onAddLink: (label: string, url: string, category: string) => void;
  onDeleteLink: (id: string) => void;
}

type TaskFilter = 'all' | 'active' | 'done';

export const NotesView: React.FC<NotesViewProps> = ({
  config,
  notes,
  tasks,
  links,
  onUpdateNotes,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onClearCompleted,
  onAddLink,
  onDeleteLink,
}) => {
  const [taskDraft, setTaskDraft] = useState('');
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCategory, setLinkCategory] = useState('Gaming');

  const surface = getSurfaceClasses(config);

  const wordCount = useMemo(() => {
    const trimmed = notes.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [notes]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'active') return tasks.filter((t) => !t.done);
    if (taskFilter === 'done') return tasks.filter((t) => t.done);
    return tasks;
  }, [tasks, taskFilter]);

  const completedCount = tasks.filter((t) => t.done).length;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = taskDraft.trim();
    if (!cleaned) return;
    onAddTask(cleaned);
    setTaskDraft('');
  };

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = linkLabel.trim();
    const url = linkUrl.trim();
    if (!label || !url) return;
    onAddLink(label, url, linkCategory.trim() || 'Personal');
    setLinkLabel('');
    setLinkUrl('');
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}>
          Notes & Shortcuts
        </h1>
        <p className={`text-sm ${surface.textSecondary}`}>
          Personal notes, daily checklist, and quick links saved locally for {config.displayName.trim() || 'Chaithu'}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Scratchpad */}
        <section className={`lg:col-span-7 flex flex-col p-6 app-radius ${surface.panel}`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
              Scratchpad
            </h2>
            <div className={`flex items-center gap-3 text-xs tabular-nums ${surface.textMuted}`}>
              <span>{wordCount} words</span>
              {notes.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdateNotes('')}
                  className="hover:text-rose-500 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <textarea
            value={notes}
            onChange={(e) => onUpdateNotes(e.target.value)}
            placeholder="Start typing notes, plans, or ideas..."
            className={`flex-1 min-h-[360px] w-full resize-none p-4 text-sm leading-relaxed app-radius-sm outline-none ${surface.input}`}
          />
        </section>

        {/* Checklist */}
        <section className={`lg:col-span-5 flex flex-col p-6 app-radius ${surface.panel}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
              Checklist
            </h2>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={onClearCompleted}
                className={`text-xs transition-colors ${surface.textMuted} hover:text-rose-500`}
              >
                Clear done ({completedCount})
              </button>
            )}
          </div>

          <div className={`grid grid-cols-3 gap-1 p-1 mb-4 app-radius-sm border ${surface.border}`}>
            {(['all', 'active', 'done'] as TaskFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTaskFilter(tab)}
                className={`py-1.5 text-xs font-medium capitalize app-radius-sm transition-colors ${
                  taskFilter === tab ? 'accent-bg' : surface.textMutedHover
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <form onSubmit={handleTaskSubmit} className="flex gap-2 mb-4">
            <input
              type="text"
              value={taskDraft}
              onChange={(e) => setTaskDraft(e.target.value)}
              placeholder="New item..."
              className={`flex-1 px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
            />
            <button
              type="submit"
              aria-label="Add item"
              className="px-3.5 py-2 app-radius-sm accent-bg shrink-0"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="flex-1 space-y-2 overflow-y-auto max-h-[280px] pr-1">
            {filteredTasks.length === 0 ? (
              <p className={`text-sm py-8 text-center ${surface.textMuted}`}>
                No items in this view.
              </p>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center gap-3 px-3.5 py-2.5 app-radius-sm ${surface.panelMuted}`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={task.done ? 'Mark incomplete' : 'Mark complete'}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                      task.done ? 'accent-bg border-transparent' : surface.border
                    }`}
                  >
                    {task.done && <Check className="h-3 w-3" />}
                  </button>
                  <span
                    className={`flex-1 text-sm ${
                      task.done ? `line-through ${surface.textMuted}` : surface.textPrimary
                    }`}
                  >
                    {task.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className={`p-1 transition-colors ${surface.textMuted} hover:text-rose-500`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Links Manager */}
      <section className={`p-6 app-radius space-y-5 ${surface.panel}`}>
        <div>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Manage Quick Links
          </h2>
          <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
            Add or remove shortcuts shown on your Home screen.
          </p>
        </div>

        <form onSubmit={handleLinkSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder="Label (e.g. Discord)"
            className={`sm:col-span-4 px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
          />
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://discord.com"
            className={`sm:col-span-4 px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
          />
          <input
            type="text"
            value={linkCategory}
            onChange={(e) => setLinkCategory(e.target.value)}
            placeholder="Category"
            className={`sm:col-span-2 px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
          />
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2.5 text-sm font-medium app-radius-sm accent-bg whitespace-nowrap"
          >
            Add Link
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {links.map((link) => (
            <div
              key={link.id}
              className={`flex items-center justify-between gap-3 p-4 app-radius-sm ${surface.panelMuted}`}
            >
              <a
                href={normalizeUrl(link.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-0"
              >
                <div className={`text-sm font-medium truncate hover:underline ${surface.textPrimary}`}>
                  {link.label}
                </div>
                <div className={`text-xs truncate ${surface.textMuted}`}>
                  {link.category} · {getDomainLabel(link.url)}
                </div>
              </a>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={normalizeUrl(link.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${link.label}`}
                  className={`p-1.5 transition-colors ${surface.textMutedHover}`}
                >
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onDeleteLink(link.id)}
                  aria-label={`Delete ${link.label}`}
                  className={`p-1.5 transition-colors ${surface.textMuted} hover:text-rose-500`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
