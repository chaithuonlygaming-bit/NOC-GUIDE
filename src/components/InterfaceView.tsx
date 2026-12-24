import React, { useState } from 'react';
import { Bookmark, Check, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { ACCENTS, BUILTIN_PRESETS, FONT_PAIRS } from '../data/presets';
import {
  FontPairId,
  InterfaceStyle,
  LayoutMode,
  RadiusId,
  SavedPreset,
  ThemeConfig,
} from '../types';
import { getSurfaceClasses } from '../utils/storage';

interface InterfaceViewProps {
  config: ThemeConfig;
  onUpdateConfig: (patch: Partial<ThemeConfig>) => void;
  onReset: () => void;
  savedPresets: SavedPreset[];
  onSavePreset: (name: string) => void;
  onApplyPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
}

export const InterfaceView: React.FC<InterfaceViewProps> = ({
  config,
  onUpdateConfig,
  onReset,
  savedPresets,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
}) => {
  const [presetName, setPresetName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const surface = getSurfaceClasses(config);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = presetName.trim();
    if (!cleaned) return;
    onSavePreset(cleaned);
    setPresetName('');
    setNotice(`Saved "${cleaned}"`);
    window.setTimeout(() => setNotice(null), 2200);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}>
            Interface & Name
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Adjust how your workspace looks, feels, and greets you.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset to Default</span>
        </button>
      </div>

      {/* Name & Identity */}
      <section className={`p-6 app-radius space-y-5 ${surface.panel}`}>
        <div>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Personal Identity
          </h2>
          <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
            Updates the header brand title, greeting, and browser tab immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>Display Name</span>
            <input
              type="text"
              maxLength={32}
              value={config.displayName}
              onChange={(e) => onUpdateConfig({ displayName: e.target.value })}
              placeholder="Chaithu"
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            />
          </label>
          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>Subtitle</span>
            <input
              type="text"
              maxLength={60}
              value={config.subtitle}
              onChange={(e) => onUpdateConfig({ subtitle: e.target.value })}
              placeholder="Personal Workspace"
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2">
          <div className="flex items-center gap-2">
            <span className={`text-xs ${surface.textSecondary}`}>Clock:</span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ clockFormat: '12h' })}
              className={`px-3 py-1.5 text-xs font-medium app-radius-sm transition-colors ${
                config.clockFormat === '12h'
                  ? 'accent-bg'
                  : `${surface.panelMuted} ${surface.textPrimary}`
              }`}
            >
              12-hour
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ clockFormat: '24h' })}
              className={`px-3 py-1.5 text-xs font-medium app-radius-sm transition-colors ${
                config.clockFormat === '24h'
                  ? 'accent-bg'
                  : `${surface.panelMuted} ${surface.textPrimary}`
              }`}
            >
              24-hour
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs ${surface.textSecondary}`}>Seconds:</span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ showSeconds: !config.showSeconds })}
              className={`px-3 py-1.5 text-xs font-medium app-radius-sm transition-colors ${
                config.showSeconds
                  ? 'accent-bg'
                  : `${surface.panelMuted} ${surface.textPrimary}`
              }`}
            >
              {config.showSeconds ? 'Shown' : 'Hidden'}
            </button>
          </div>
        </div>
      </section>

      {/* Theme Mode, Surface Style, Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Color Mode
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onUpdateConfig({ colorMode: 'dark' })}
              className={`flex flex-col items-center justify-center gap-2 p-4 app-radius-sm border transition-colors ${
                config.colorMode === 'dark'
                  ? 'accent-border ring-2 ' + surface.panelMuted
                  : surface.panelMuted
              }`}
            >
              <Moon className={`h-5 w-5 ${surface.textPrimary}`} />
              <span className={`text-sm font-medium ${surface.textPrimary}`}>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ colorMode: 'light' })}
              className={`flex flex-col items-center justify-center gap-2 p-4 app-radius-sm border transition-colors ${
                config.colorMode === 'light'
                  ? 'accent-border ring-2 ' + surface.panelMuted
                  : surface.panelMuted
              }`}
            >
              <Sun className={`h-5 w-5 ${surface.textPrimary}`} />
              <span className={`text-sm font-medium ${surface.textPrimary}`}>Light</span>
            </button>
          </div>
        </section>

        <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Surface Style
          </h2>
          <div className="space-y-2">
            {(
              [
                { id: 'frosted', name: 'Frosted', desc: 'Translucent glass over background' },
                { id: 'editorial', name: 'Editorial', desc: 'Solid high-contrast crisp panels' },
                { id: 'minimal', name: 'Minimal', desc: 'Open canvas with fine hairlines' },
              ] as { id: InterfaceStyle; name: string; desc: string }[]
            ).map((style) => {
              const active = config.interfaceStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onUpdateConfig({ interfaceStyle: style.id })}
                  className={`flex w-full items-center justify-between px-4 py-2.5 text-left app-radius-sm border transition-colors ${
                    active ? 'accent-border ring-1 ' + surface.panelMuted : surface.panelMuted
                  }`}
                >
                  <div>
                    <div className={`text-sm font-medium ${surface.textPrimary}`}>{style.name}</div>
                    <div className={`text-xs ${surface.textMuted}`}>{style.desc}</div>
                  </div>
                  {active && <Check className="h-4 w-4 accent-text shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Home Layout
          </h2>
          <div className="space-y-2">
            {(
              [
                { id: 'dashboard', name: 'Dashboard', desc: 'Links, tasks, notes & clock' },
                { id: 'spotlight', name: 'Spotlight', desc: 'Centered clock highlighting wallpaper' },
                { id: 'split', name: 'Split Studio', desc: 'Backdrop left, tools right' },
              ] as { id: LayoutMode; name: string; desc: string }[]
            ).map((mode) => {
              const active = config.layoutMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onUpdateConfig({ layoutMode: mode.id })}
                  className={`flex w-full items-center justify-between px-4 py-2.5 text-left app-radius-sm border transition-colors ${
                    active ? 'accent-border ring-1 ' + surface.panelMuted : surface.panelMuted
                  }`}
                >
                  <div>
                    <div className={`text-sm font-medium ${surface.textPrimary}`}>{mode.name}</div>
                    <div className={`text-xs ${surface.textMuted}`}>{mode.desc}</div>
                  </div>
                  {active && <Check className="h-4 w-4 accent-text shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Accent, Fonts & Corners */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className={`lg:col-span-6 p-6 app-radius space-y-4 ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Typography Pair
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FONT_PAIRS.map((fp) => {
              const active = config.fontPair === fp.id;
              return (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => onUpdateConfig({ fontPair: fp.id as FontPairId })}
                  className={`p-4 text-left app-radius-sm border transition-colors ${
                    active ? 'accent-border ring-1 ' + surface.panelMuted : surface.panelMuted
                  }`}
                >
                  <div
                    className={`text-lg font-semibold ${surface.textPrimary}`}
                    style={{ fontFamily: fp.display }}
                  >
                    {fp.name}
                  </div>
                  <div className={`text-xs mt-0.5 ${surface.textSecondary}`}>{fp.sample}</div>
                  <div className={`text-[11px] mt-1 ${surface.textMuted}`}>{fp.description}</div>
                </button>
              );
            })}
          </div>
        </section>

        <section className={`lg:col-span-6 p-6 app-radius space-y-6 ${surface.panel}`}>
          <div className="space-y-3">
            <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
              Accent Color
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ACCENTS.map((accent) => {
                const active = config.accentId === accent.id;
                return (
                  <button
                    key={accent.id}
                    type="button"
                    onClick={() => onUpdateConfig({ accentId: accent.id })}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 app-radius-sm border transition-colors ${
                      active ? 'accent-border ring-1 ' + surface.panelMuted : surface.panelMuted
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full shrink-0"
                      style={{ backgroundColor: accent.hex }}
                    />
                    <span className={`text-xs font-medium ${surface.textPrimary}`}>{accent.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className={`text-sm font-semibold ${surface.textPrimary}`}>Corner Radius</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'sharp', label: 'Sharp' },
                  { id: 'soft', label: 'Soft' },
                  { id: 'rounded', label: 'Rounded' },
                ] as { id: RadiusId; label: string }[]
              ).map((item) => {
                const active = config.radius === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateConfig({ radius: item.id })}
                    className={`py-2 text-xs font-medium app-radius-sm border transition-colors ${
                      active
                        ? 'accent-bg border-transparent'
                        : `${surface.panelMuted} ${surface.textPrimary}`
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Presets Section */}
      <section className={`p-6 app-radius space-y-5 ${surface.panel}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
              Saved Presets
            </h2>
            <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
              Switch between saved background and interface combinations in one click.
            </p>
          </div>
          <form onSubmit={handleSave} className="flex gap-2">
            <input
              type="text"
              maxLength={28}
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset name..."
              className={`w-48 px-3 py-2 text-xs app-radius-sm outline-none ${surface.input}`}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Save Look</span>
            </button>
          </form>
        </div>

        {notice && <p className="text-xs accent-text">{notice}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BUILTIN_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className={`p-4 text-left app-radius-sm transition-colors ${surface.panelMuted}`}
            >
              <div className={`text-sm font-semibold ${surface.textPrimary}`}>{preset.name}</div>
              <div className={`text-xs mt-1 ${surface.textMuted}`}>
                {preset.config.colorMode === 'dark' ? 'Dark' : 'Light'} ·{' '}
                {preset.config.interfaceStyle} · {preset.config.fontPair}
              </div>
            </button>
          ))}

          {savedPresets.map((preset) => (
            <div
              key={preset.id}
              className={`flex items-start justify-between gap-2 p-4 app-radius-sm ${surface.panelMuted}`}
            >
              <button
                type="button"
                onClick={() => onApplyPreset(preset)}
                className="flex-1 text-left min-w-0"
              >
                <div className={`text-sm font-semibold truncate ${surface.textPrimary}`}>
                  {preset.name}
                </div>
                <div className={`text-xs mt-1 ${surface.textMuted}`}>
                  {preset.config.colorMode === 'dark' ? 'Dark' : 'Light'} ·{' '}
                  {preset.config.interfaceStyle} · {preset.savedAt}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeletePreset(preset.id)}
                aria-label={`Delete preset ${preset.name}`}
                className={`p-1 transition-colors ${surface.textMuted} hover:text-rose-500`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
