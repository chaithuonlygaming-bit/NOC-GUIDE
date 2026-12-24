import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { WALLPAPERS } from '../data/presets';
import { QuickLink, TaskItem, ThemeConfig } from '../types';
import { getDomainLabel, getSurfaceClasses, normalizeUrl } from '../utils/storage';

interface HomeViewProps {
  config: ThemeConfig;
  now: Date;
  links: QuickLink[];
  tasks: TaskItem[];
  notes: string;
  onUpdateConfig: (patch: Partial<ThemeConfig>) => void;
  onOpenCustomizer: () => void;
  onAddLink: (label: string, url: string, category: string) => void;
  onDeleteLink: (id: string) => void;
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onUpdateNotes: (notes: string) => void;
}

function getGreeting(hour: number): string {
  if (hour < 5) return 'Good evening';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const HomeView: React.FC<HomeViewProps> = ({
  config,
  now,
  links,
  tasks,
  notes,
  onUpdateConfig,
  onOpenCustomizer,
  onAddLink,
  onDeleteLink,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onUpdateNotes,
}) => {
  const [taskDraft, setTaskDraft] = useState('');
  const [showAddLink, setShowAddLink] = useState(false);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCategory, setLinkCategory] = useState('Personal');

  const surface = getSurfaceClasses(config);
  const displayName = config.displayName.trim() || 'Chaithu';

  const formattedTime = useMemo(() => {
    return now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: config.showSeconds ? '2-digit' : undefined,
      hour12: config.clockFormat === '12h',
    });
  }, [now, config.clockFormat, config.showSeconds]);

  const formattedDate = useMemo(() => {
    return now.toLocaleDateString([], {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }, [now]);

  const activeWallpaperName = useMemo(() => {
    if (config.backgroundKind === 'wallpaper') {
      return WALLPAPERS.find((w) => w.id === config.backgroundId)?.name ?? 'Alpine Dusk';
    }
    if (config.backgroundKind === 'custom') return 'Custom image';
    if (config.backgroundKind === 'gradient') return 'Gradient backdrop';
    return 'Solid surface';
  }, [config.backgroundKind, config.backgroundId]);

  const pendingCount = tasks.filter((t) => !t.done).length;
  const greeting = getGreeting(now.getHours());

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
    setLinkCategory('Personal');
    setShowAddLink(false);
  };

  const wallpaperStrip = (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${surface.textSecondary}`}>
          Quick Background Switch
        </span>
        <span className={`text-xs ${surface.textMuted}`}>
          {activeWallpaperName} · {config.interfaceStyle}
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {WALLPAPERS.map((wp) => {
          const active =
            config.backgroundKind === 'wallpaper' && config.backgroundId === wp.id;
          return (
            <button
              key={wp.id}
              type="button"
              onClick={() =>
                onUpdateConfig({
                  backgroundKind: 'wallpaper',
                  backgroundId: wp.id,
                  colorMode: wp.recommendedMode,
                })
              }
              className={`group relative aspect-[16/10] overflow-hidden app-radius-sm border transition-all duration-150 ${
                active
                  ? 'accent-border ring-2 ring-offset-0 scale-[1.01]'
                  : `${surface.border} opacity-85 hover:opacity-100`
              }`}
              style={{ backgroundImage: wp.fallbackGradient }}
              title={`Switch background to ${wp.name}`}
            >
              <img
                src={wp.src}
                alt={wp.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <span className="absolute inset-x-2 bottom-1.5 text-left text-[11px] font-medium text-white truncate">
                {wp.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  /* SPOTLIGHT LAYOUT */
  if (config.layoutMode === 'spotlight') {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-88px)] max-w-5xl flex-col justify-between px-6 py-10">
        <div className="flex flex-1 flex-col items-center justify-center text-center py-12">
          <p className={`text-sm font-medium ${surface.textSecondary}`}>
            {formattedDate} · {config.subtitle || 'Personal Workspace'}
          </p>
          <div className={`mt-4 font-display text-6xl sm:text-8xl font-semibold tracking-tight tabular-nums ${surface.textPrimary}`}>
            {formattedTime}
          </div>
          <h1 className={`mt-3 font-display text-2xl sm:text-4xl font-semibold tracking-tight text-balance ${surface.textPrimary}`}>
            {greeting}, {displayName}.
          </h1>

          {/* Compact Quick Links Dock */}
          <div className={`mt-10 inline-flex flex-wrap items-center justify-center gap-2 p-2 app-radius ${surface.panel}`}>
            {links.slice(0, 6).map((link) => (
              <a
                key={link.id}
                href={normalizeUrl(link.url)}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
              >
                <span>{link.label}</span>
                <ArrowUpRight className={`h-3.5 w-3.5 ${surface.textMuted}`} />
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenCustomizer}
            className="mt-7 flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Change Background & Interface</span>
          </button>
        </div>

        <div className={`p-5 app-radius ${surface.panel}`}>{wallpaperStrip}</div>
      </div>
    );
  }

  /* SPLIT STUDIO LAYOUT */
  if (config.layoutMode === 'split') {
    return (
      <div className="mx-auto grid min-h-[calc(100vh-88px)] max-w-7xl grid-cols-1 lg:grid-cols-12 gap-8 px-6 py-8 items-stretch">
        {/* Left open focal canvas */}
        <section className="lg:col-span-7 flex flex-col justify-between py-4 lg:py-8">
          <div className="space-y-4">
            <p className={`text-sm ${surface.textSecondary}`}>
              {formattedDate} · {config.subtitle || 'Personal Workspace'}
            </p>
            <h1 className={`font-display text-4xl sm:text-6xl font-semibold tracking-tight text-balance max-w-xl ${surface.textPrimary}`}>
              {greeting}, {displayName}.
            </h1>
            <div className={`font-display text-5xl sm:text-7xl font-medium tracking-tight tabular-nums pt-2 ${surface.textPrimary}`}>
              {formattedTime}
            </div>
            <div className="pt-4">
              <button
                type="button"
                onClick={onOpenCustomizer}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Customize Look</span>
              </button>
            </div>
          </div>

          <div className={`mt-10 p-5 app-radius ${surface.panel}`}>{wallpaperStrip}</div>
        </section>

        {/* Right workspace column */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          <div className={`p-6 app-radius ${surface.panel}`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Today&apos;s Tasks
              </h2>
              <span className={`text-xs tabular-nums ${surface.textMuted}`}>
                {pendingCount} remaining
              </span>
            </div>
            <form onSubmit={handleTaskSubmit} className="flex gap-2 mb-4">
              <input
                type="text"
                value={taskDraft}
                onChange={(e) => setTaskDraft(e.target.value)}
                placeholder="Add a task..."
                className={`flex-1 px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
              <button
                type="submit"
                aria-label="Add task"
                className="px-3.5 py-2 app-radius-sm accent-bg shrink-0"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>
            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {tasks.length === 0 ? (
                <p className={`text-sm py-3 ${surface.textMuted}`}>No tasks yet. Add one above.</p>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-center gap-3 px-3 py-2.5 app-radius-sm ${surface.panelMuted}`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={task.done ? 'Mark incomplete' : 'Mark complete'}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                        task.done
                          ? 'accent-bg border-transparent'
                          : surface.border
                      }`}
                    >
                      {task.done && <Check className="h-3 w-3" />}
                    </button>
                    <span
                      className={`flex-1 text-sm truncate ${
                        task.done ? `line-through ${surface.textMuted}` : surface.textPrimary
                      }`}
                    >
                      {task.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete task ${task.title}`}
                      className={`p-1 transition-colors ${surface.textMuted} hover:text-rose-500`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`flex-1 flex flex-col p-6 app-radius ${surface.panel}`}>
            <h2 className={`font-display text-lg font-semibold mb-3 ${surface.textPrimary}`}>
              Quick Notes
            </h2>
            <textarea
              value={notes}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="Write ideas, links, or reminders..."
              className={`flex-1 min-h-[180px] w-full resize-none p-3.5 text-sm leading-relaxed app-radius-sm outline-none ${surface.input}`}
            />
          </div>
        </aside>
      </div>
    );
  }

  /* DEFAULT DASHBOARD LAYOUT */
  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Hero Banner */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 py-2">
        <div className="space-y-1.5">
          <p className={`text-sm font-medium ${surface.textSecondary}`}>
            {formattedDate} · {config.subtitle || 'Personal Workspace'}
          </p>
          <h1 className={`font-display text-4xl sm:text-5xl font-semibold tracking-tight text-balance ${surface.textPrimary}`}>
            {greeting}, {displayName}.
          </h1>
        </div>
        <div className="flex flex-col items-start md:items-end gap-2">
          <div className={`font-display text-4xl sm:text-5xl font-medium tracking-tight tabular-nums ${surface.textPrimary}`}>
            {formattedTime}
          </div>
          <div className={`text-xs ${surface.textMuted}`}>
            {activeWallpaperName} · {config.colorMode === 'dark' ? 'Dark' : 'Light'} mode · {pendingCount} open tasks
          </div>
        </div>
      </section>

      {/* Inline Background Switcher */}
      <section className={`p-5 app-radius ${surface.panel}`}>{wallpaperStrip}</section>

      {/* Main 2-column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Quick Links */}
        <section className={`lg:col-span-7 p-6 app-radius flex flex-col ${surface.panel}`}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className={`font-display text-xl font-semibold ${surface.textPrimary}`}>
                Quick Links
              </h2>
              <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
                {links.length} shortcuts pinned for {displayName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddLink((v) => !v)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showAddLink ? 'Cancel' : 'Add Link'}</span>
            </button>
          </div>

          {showAddLink && (
            <form
              onSubmit={handleLinkSubmit}
              className={`mb-5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3.5 app-radius-sm border ${surface.border}`}
            >
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Name (e.g. Steam)"
                className={`sm:col-span-4 px-3 py-2 text-xs app-radius-sm outline-none ${surface.input}`}
              />
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className={`sm:col-span-4 px-3 py-2 text-xs app-radius-sm outline-none ${surface.input}`}
              />
              <input
                type="text"
                value={linkCategory}
                onChange={(e) => setLinkCategory(e.target.value)}
                placeholder="Group"
                className={`sm:col-span-2 px-3 py-2 text-xs app-radius-sm outline-none ${surface.input}`}
              />
              <button
                type="submit"
                className="sm:col-span-2 px-3 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap"
              >
                Save
              </button>
            </form>
          )}

          {links.length === 0 ? (
            <div className={`flex-1 flex items-center justify-center py-10 text-sm ${surface.textMuted}`}>
              No quick links yet. Click Add Link to pin your favorite sites.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {links.map((link) => (
                <div
                  key={link.id}
                  className={`group relative flex flex-col justify-between p-4 app-radius-sm transition-colors ${surface.panelMuted}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={normalizeUrl(link.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-medium text-sm hover:underline truncate ${surface.textPrimary}`}
                    >
                      {link.label}
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteLink(link.id)}
                      aria-label={`Remove ${link.label}`}
                      className={`opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity ${surface.textMuted} hover:text-rose-500`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <a
                    href={normalizeUrl(link.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-3 flex items-center justify-between text-xs ${surface.textMuted}`}
                  >
                    <span className="truncate">
                      {link.category} · {getDomainLabel(link.url)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 ml-1" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Daily Checklist */}
        <section className={`lg:col-span-5 p-6 app-radius flex flex-col ${surface.panel}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`font-display text-xl font-semibold ${surface.textPrimary}`}>
              Focus List
            </h2>
            <span className={`text-xs tabular-nums ${surface.textMuted}`}>
              {pendingCount} open
            </span>
          </div>

          <form onSubmit={handleTaskSubmit} className="flex gap-2 mb-4">
            <input
              type="text"
              value={taskDraft}
              onChange={(e) => setTaskDraft(e.target.value)}
              placeholder="Add a task for today..."
              className={`flex-1 px-3.5 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
            />
            <button
              type="submit"
              aria-label="Add task"
              className="px-3.5 py-2 app-radius-sm accent-bg shrink-0"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="flex-1 space-y-2 overflow-y-auto max-h-[260px] pr-1">
            {tasks.length === 0 ? (
              <p className={`text-sm py-6 text-center ${surface.textMuted}`}>
                All clear. Add a task whenever you need one.
              </p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center gap-3 px-3.5 py-2.5 app-radius-sm transition-colors ${surface.panelMuted}`}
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
                    className={`flex-1 text-sm leading-snug ${
                      task.done ? `line-through ${surface.textMuted}` : surface.textPrimary
                    }`}
                  >
                    {task.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task ${task.title}`}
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

      {/* Scratchpad Notes */}
      <section className={`p-6 app-radius ${surface.panel}`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Quick Notes
          </h2>
          <span className={`text-xs ${surface.textMuted}`}>Auto-saved locally</span>
        </div>
        <textarea
          value={notes}
          onChange={(e) => onUpdateNotes(e.target.value)}
          rows={4}
          placeholder="Write down notes, game loadouts, or daily goals..."
          className={`w-full resize-y p-4 text-sm leading-relaxed app-radius-sm outline-none ${surface.input}`}
        />
      </section>
    </div>
  );
};
