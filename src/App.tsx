/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Phone, SlidersHorizontal } from 'lucide-react';
import { BackgroundLayer } from './components/BackgroundLayer';
import { SiteLandingView } from './components/SiteLandingView';
import { ACCENTS, DEFAULT_CONFIG, FONT_PAIRS } from './data/presets';

const BackgroundView = lazy(() =>
  import('./components/BackgroundView').then((m) => ({ default: m.BackgroundView }))
);
const CustomizerDrawer = lazy(() =>
  import('./components/CustomizerDrawer').then((m) => ({ default: m.CustomizerDrawer }))
);
const DataCheckerView = lazy(() =>
  import('./components/DataCheckerView').then((m) => ({ default: m.DataCheckerView }))
);
const FileStatusView = lazy(() =>
  import('./components/FileStatusView').then((m) => ({ default: m.FileStatusView }))
);
const DrawingReaderView = lazy(() =>
  import('./components/DrawingReaderView').then((m) => ({ default: m.DrawingReaderView }))
);
const HomeView = lazy(() =>
  import('./components/HomeView').then((m) => ({ default: m.HomeView }))
);
const InterfaceView = lazy(() =>
  import('./components/InterfaceView').then((m) => ({ default: m.InterfaceView }))
);
const NocAgentView = lazy(() =>
  import('./components/NocAgentView').then((m) => ({ default: m.NocAgentView }))
);
const StatePortalsView = lazy(() =>
  import('./components/StatePortalsView').then((m) => ({ default: m.StatePortalsView }))
);
const GovtOrdersView = lazy(() =>
  import('./components/GovtOrdersView').then((m) => ({ default: m.GovtOrdersView }))
);
import {
  ActiveTab,
  LanguageCode,
  NocChatMessage,
  NocDomain,
  QuickLink,
  SavedPreset,
  SavedReportEntry,
  TaskItem,
  ThemeConfig,
  TrackedNocFile,
} from './types';
import {
  getSurfaceClasses,
  loadChatMessages,
  loadConfig,
  loadLinks,
  loadNotes,
  loadSavedPresets,
  loadSavedReports,
  loadTasks,
  loadTrackedFiles,
  saveChatMessages,
  saveConfig,
  saveLinks,
  saveNotes,
  saveSavedPresets,
  saveSavedReports,
  saveTasks,
  saveTrackedFiles,
} from './utils/storage';

const RADIUS_MAP = {
  sharp: { base: '0.25rem', sm: '0.1875rem' },
  soft: { base: '0.75rem', sm: '0.5rem' },
  rounded: { base: '1.25rem', sm: '0.75rem' },
};

export default function App() {
  const [config, setConfig] = useState<ThemeConfig>(() => loadConfig());
  const [links, setLinks] = useState<QuickLink[]>(() => loadLinks());
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadTasks());
  const [notes, setNotes] = useState<string>(() => loadNotes());
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() => loadSavedPresets());
  const [savedReports, setSavedReports] = useState<SavedReportEntry[]>(() => loadSavedReports());
  const [trackedFiles, setTrackedFiles] = useState<TrackedNocFile[]>(() => loadTrackedFiles());
  const [selectedState, setSelectedState] = useState<string>('Telangana');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [checkerDomain, setCheckerDomain] = useState<NocDomain>('all');
  const [agentMessages, setAgentMessages] = useState<NocChatMessage[]>(() => loadChatMessages());
  const [pendingQuery, setPendingQuery] = useState<{
    prompt: string;
    domain: NocDomain;
    id: number;
  } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  // Only tick clock when Personal Hub view is active to prevent idle re-renders
  useEffect(() => {
    if (activeTab !== 'notes') return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [activeTab]);

  // Sync theme CSS variables, dark mode class, and document title
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', config.colorMode === 'dark');

    const accent = ACCENTS.find((a) => a.id === config.accentId) ?? ACCENTS[0];
    const fontPair = FONT_PAIRS.find((f) => f.id === config.fontPair) ?? FONT_PAIRS[0];
    const radius = RADIUS_MAP[config.radius] ?? RADIUS_MAP.soft;

    root.style.setProperty('--app-accent', accent.hex);
    root.style.setProperty('--app-accent-hover', accent.hoverHex);
    root.style.setProperty('--app-accent-fg', accent.fgHex);
    root.style.setProperty('--font-display', fontPair.display);
    root.style.setProperty('--font-body', fontPair.body);
    root.style.setProperty('--app-radius', radius.base);
    root.style.setProperty('--app-radius-sm', radius.sm);

    const tabTitles: Record<ActiveTab, string> = {
      home: 'noc-guide – Fire Safety NOC, Environment Clearance & PCB Guide (India)',
      agent: 'Daily Standards & Regulatory Updates | noc-guide',
      checker: 'NOC Eligibility & Compliance Data Checker | noc-guide',
      drawings: 'Drawing Reader & Compliance Audit | noc-guide',
      portals: 'State Fire, SEIAA & PCB Portals Directory (India) | noc-guide',
      orders: 'Government Orders, Acts & Notifications | noc-guide',
      notes: 'Compliance Workspace & Notes | noc-guide',
      background: 'Background Settings | noc-guide',
      interface: 'Interface Settings | noc-guide',
    };
    document.title = tabTitles[activeTab] ?? 'noc-guide – Fire Safety NOC, Environment Clearance & PCB Guide (India)';
    saveConfig(config);
  }, [config, activeTab]);

  useEffect(() => {
    saveLinks(links);
  }, [links]);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    saveSavedPresets(savedPresets);
  }, [savedPresets]);

  useEffect(() => {
    saveChatMessages(agentMessages);
  }, [agentMessages]);

  useEffect(() => {
    saveSavedReports(savedReports);
  }, [savedReports]);

  useEffect(() => {
    saveTrackedFiles(trackedFiles);
  }, [trackedFiles]);

  // Close drawer on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const updateConfig = (patch: Partial<ThemeConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const resetConfig = () => {
    setConfig({ ...DEFAULT_CONFIG });
  };

  const handleSavePreset = (name: string) => {
    const stamp = new Date().toLocaleDateString([], { month: 'short', day: 'numeric' });
    const next: SavedPreset = {
      id: `preset-${Date.now()}`,
      name,
      savedAt: stamp,
      config: { ...config },
    };
    setSavedPresets((prev) => [next, ...prev]);
  };

  const handleApplyPreset = (preset: SavedPreset) => {
    setConfig((prev) => ({
      ...preset.config,
      displayName: prev.displayName,
      subtitle: prev.subtitle,
    }));
  };

  const handleDeletePreset = (id: string) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddLink = (label: string, url: string, category: string) => {
    setLinks((prev) => [...prev, { id: `link-${Date.now()}`, label, url, category }]);
  };

  const handleDeleteLink = (id: string) => {
    setLinks((prev) => prev.filter((l) => l.id !== id));
  };

  const handleAddTask = (title: string) => {
    setTasks((prev) => [
      { id: `task-${Date.now()}`, title, done: false, createdAt: 'Today' },
      ...prev,
    ]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const surface = getSurfaceClasses(config);
  const brandName = config.displayName.trim() || 'Chaithu';

  const handleSaveReport = (entry: SavedReportEntry) => {
    setSavedReports((prev) => [entry, ...prev].slice(0, 30));
  };

  const handleDeleteReport = (id: string) => {
    setSavedReports((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearReports = () => {
    setSavedReports([]);
  };

  const handleUpdateAppliedFixes = (id: string, appliedFixes: number[]) => {
    setSavedReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, appliedFixes } : r))
    );
  };

  const handleSaveTrackedFile = (entry: TrackedNocFile) => {
    setTrackedFiles((prev) => [entry, ...prev].slice(0, 60));
  };

  const handleUpdateTrackedFile = (id: string, patch: Partial<TrackedNocFile>) => {
    setTrackedFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...patch } : f))
    );
  };

  const handleDeleteTrackedFile = (id: string) => {
    setTrackedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'agent', label: 'NOC Agent' },
    { id: 'checker', label: 'Data Checker' },
    { id: 'status', label: 'File Status' },
    { id: 'drawings', label: 'Drawing Reader' },
    { id: 'portals', label: 'State Portals' },
    { id: 'orders', label: 'Govt Orders' },
  ];

  const handleGoToChecker = (domain?: NocDomain, state?: string) => {
    if (domain) setCheckerDomain(domain);
    if (state) setSelectedState(state);
    setActiveTab('checker');
  };

  const handleAskFromLanding = (prompt: string, domain: NocDomain = 'all', state?: string) => {
    if (state) setSelectedState(state);
    setPendingQuery({ prompt, domain, id: Date.now() });
    setActiveTab('home');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* Live customizable full-bleed background */}
      <BackgroundLayer config={config} />

      {/* Foreground app shell */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Clean 3-zone Top Bar Contract */}
        <header className={`sticky top-0 z-30 transition-colors duration-200 ${surface.headerBg}`}>
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
            {/* Zone 1: Single-line Brand Wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`font-display text-lg font-semibold tracking-tight whitespace-nowrap shrink-0 truncate max-w-[180px] ${surface.textPrimary}`}
            >
              {brandName}
            </button>

            {/* Zone 2: Concise single-line navigation links */}
            <nav className="hidden md:flex items-center gap-5 lg:gap-7" aria-label="Primary navigation">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative flex h-16 items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active ? surface.textPrimary : surface.textMutedHover
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                        style={{ backgroundColor: 'var(--app-accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Subtle primary customize action */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Customize</span>
            </button>
          </div>

          {/* Mobile single-line nav strip */}
          <nav
            className={`flex md:hidden items-center gap-5 overflow-x-auto px-6 py-2.5 border-t ${surface.border}`}
            aria-label="Mobile navigation"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'accent-text font-semibold' : surface.textMuted
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Active page content */}
        <main className="flex-1">
          {activeTab === 'home' && (
            <SiteLandingView
              config={config}
              selectedState={selectedState}
              onStateChange={setSelectedState}
              language={language}
              onLanguageChange={setLanguage}
              messages={agentMessages}
              onMessagesChange={setAgentMessages}
              onOpenChecker={handleGoToChecker}
              pendingQuery={pendingQuery}
              onPendingQueryHandled={() => setPendingQuery(null)}
            />
          )}

          <Suspense
            fallback={
              <div className="mx-auto max-w-6xl px-6 py-16 text-center text-sm opacity-70">
                Loading view...
              </div>
            }
          >
            {activeTab === 'agent' && (
              <NocAgentView
                config={config}
                onGoToChecker={(d) => handleGoToChecker(d)}
                onOpenPortals={() => setActiveTab('portals')}
                selectedState={selectedState}
                onStateChange={setSelectedState}
                language={language}
                onLanguageChange={setLanguage}
              />
            )}

            {activeTab === 'checker' && (
              <DataCheckerView
                config={config}
                initialDomain={checkerDomain}
                selectedState={selectedState}
                onStateChange={setSelectedState}
                language={language}
                onLanguageChange={setLanguage}
                savedReports={savedReports}
                onSaveReport={handleSaveReport}
                onDeleteReport={handleDeleteReport}
                onClearReports={handleClearReports}
                onUpdateAppliedFixes={handleUpdateAppliedFixes}
              />
            )}

            {activeTab === 'status' && (
              <FileStatusView
                config={config}
                selectedState={selectedState}
                onStateChange={setSelectedState}
                trackedFiles={trackedFiles}
                onSaveTrackedFile={handleSaveTrackedFile}
                onUpdateTrackedFile={handleUpdateTrackedFile}
                onDeleteTrackedFile={handleDeleteTrackedFile}
              />
            )}

            {activeTab === 'drawings' && (
              <DrawingReaderView
                config={config}
                selectedState={selectedState}
                onStateChange={setSelectedState}
                language={language}
                onLanguageChange={setLanguage}
              />
            )}

            {activeTab === 'portals' && (
              <StatePortalsView
                config={config}
                selectedState={selectedState}
                onStateChange={setSelectedState}
                onAskAboutState={handleAskFromLanding}
                onCheckForState={handleGoToChecker}
              />
            )}

            {activeTab === 'orders' && (
              <GovtOrdersView
                config={config}
                selectedState={selectedState}
                onStateChange={setSelectedState}
                onAskAboutOrder={handleAskFromLanding}
              />
            )}

            {activeTab === 'notes' && (
              <HomeView
                config={config}
                now={now}
                links={links}
                tasks={tasks}
                notes={notes}
                onUpdateConfig={updateConfig}
                onOpenCustomizer={() => setDrawerOpen(true)}
                onAddLink={handleAddLink}
                onDeleteLink={handleDeleteLink}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onUpdateNotes={setNotes}
              />
            )}

            {activeTab === 'background' && (
              <BackgroundView config={config} onUpdateConfig={updateConfig} />
            )}

            {activeTab === 'interface' && (
              <InterfaceView
                config={config}
                onUpdateConfig={updateConfig}
                onReset={resetConfig}
                savedPresets={savedPresets}
                onSavePreset={handleSavePreset}
                onApplyPreset={handleApplyPreset}
                onDeletePreset={handleDeletePreset}
              />
            )}
          </Suspense>
        </main>

        {/* Quiet minimal footer on inner views */}
        {activeTab !== 'home' && (
          <footer className="px-6 py-5">
            <div className={`mx-auto flex flex-wrap max-w-6xl items-center justify-between gap-3 text-xs ${surface.textMuted}`}>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className={surface.textMutedHover}
                >
                  {brandName} · Back to Home
                </button>
                <a
                  href="tel:9160870203"
                  className={`inline-flex items-center gap-1.5 font-medium transition-colors tabular-nums ${surface.textMutedHover}`}
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span>Contact: 9160870203</span>
                </a>
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Slide-over live customization drawer (lazy-loaded only when opened) */}
      {drawerOpen && (
        <Suspense fallback={null}>
          <CustomizerDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            config={config}
            onUpdate={updateConfig}
            onReset={resetConfig}
            savedPresets={savedPresets}
            onSavePreset={handleSavePreset}
            onApplyPreset={handleApplyPreset}
            onDeletePreset={handleDeletePreset}
          />
        </Suspense>
      )}
    </div>
  );
}
