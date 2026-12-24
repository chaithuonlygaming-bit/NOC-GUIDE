import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ImagePlus,
  Link2,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCENTS,
  BUILTIN_PRESETS,
  FONT_PAIRS,
  GRADIENTS,
  SOLIDS,
  WALLPAPERS,
} from '../data/presets';
import {
  FontPairId,
  InterfaceStyle,
  LayoutMode,
  RadiusId,
  SavedPreset,
  ThemeConfig,
} from '../types';
import { compressImageFile, getSurfaceClasses } from '../utils/storage';

interface CustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
  config: ThemeConfig;
  onUpdate: (patch: Partial<ThemeConfig>) => void;
  onReset: () => void;
  savedPresets: SavedPreset[];
  onSavePreset: (name: string) => void;
  onApplyPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
}

type DrawerSection = 'background' | 'interface' | 'identity' | 'presets';

export const CustomizerDrawer: React.FC<CustomizerDrawerProps> = ({
  open,
  onClose,
  config,
  onUpdate,
  onReset,
  savedPresets,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
}) => {
  const [section, setSection] = useState<DrawerSection>('background');
  const [urlDraft, setUrlDraft] = useState(config.customImageUrl || '');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const isDark = config.colorMode === 'dark';
  const surface = getSurfaceClasses({ ...config, interfaceStyle: 'editorial' });
  const subtleBg = isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-100 border-zinc-200';
  const divider = isDark ? 'border-zinc-800' : 'border-zinc-200';

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 1920, 0.82);
      onUpdate({
        backgroundKind: 'custom',
        customImageDataUrl: dataUrl,
        backgroundId: 'custom-upload',
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      event.target.value = '';
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlDraft.trim();
    if (!cleaned) return;
    setUploadError(null);
    onUpdate({
      backgroundKind: 'custom',
      customImageDataUrl: null,
      customImageUrl: cleaned,
      backgroundId: 'custom-url',
    });
  };

  const handlePresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = presetName.trim();
    if (!name) return;
    onSavePreset(name);
    setPresetName('');
    setPresetNotice(`Saved "${name}"`);
    window.setTimeout(() => setPresetNotice(null), 2200);
  };

  const navItems: { id: DrawerSection; label: string }[] = [
    { id: 'background', label: 'Background' },
    { id: 'interface', label: 'Interface' },
    { id: 'identity', label: 'Name' },
    { id: 'presets', label: 'Presets' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Customize interface and background">
      {/* Soft backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close customization panel"
        className="fixed inset-0 bg-black/30 backdrop-blur-[1px] transition-opacity"
      />

      <aside
        className={`relative z-10 flex h-full w-full max-w-[400px] flex-col shadow-2xl border-l ${
          isDark
            ? 'bg-zinc-950/95 border-zinc-800 text-zinc-100'
            : 'bg-white/95 border-zinc-200 text-zinc-900'
        } backdrop-blur-xl`}
      >
        {/* Drawer header */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${divider}`}>
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight">Customize Studio</h2>
            <p className={`text-xs ${surface.textMuted}`}>Changes apply live and save automatically</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className={`flex h-9 w-9 items-center justify-center app-radius-sm transition-colors ${
              isDark ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-100 text-zinc-600'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section tabs */}
        <div className={`px-6 pt-3 pb-3 border-b ${divider}`}>
          <div className={`grid grid-cols-4 gap-1 p-1 app-radius-sm border ${subtleBg}`}>
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? isDark
                        ? 'bg-zinc-800 text-white shadow-sm'
                        : 'bg-white text-zinc-950 shadow-sm'
                      : isDark
                        ? 'text-zinc-400 hover:text-zinc-200'
                        : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {section === 'background' && (
            <>
              {/* Wallpapers */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Wallpapers</span>
                  <span className={`text-xs ${surface.textMuted}`}>6 curated</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {WALLPAPERS.map((wp) => {
                    const selected =
                      config.backgroundKind === 'wallpaper' && config.backgroundId === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() =>
                          onUpdate({
                            backgroundKind: 'wallpaper',
                            backgroundId: wp.id,
                            colorMode: wp.recommendedMode,
                          })
                        }
                        className={`group relative aspect-[16/10] overflow-hidden app-radius-sm border text-left transition-transform duration-150 active:scale-[0.98] ${
                          selected ? 'accent-border ring-2 ring-offset-0' : divider
                        }`}
                        style={{ backgroundImage: wp.fallbackGradient }}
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
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                        <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between">
                          <span className="text-xs font-medium text-white truncate">{wp.name}</span>
                          {selected && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full accent-bg">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gradients */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Gradients</span>
                <div className="grid grid-cols-3 gap-2">
                  {GRADIENTS.map((grad) => {
                    const selected =
                      config.backgroundKind === 'gradient' && config.backgroundId === grad.id;
                    return (
                      <button
                        key={grad.id}
                        type="button"
                        onClick={() =>
                          onUpdate({
                            backgroundKind: 'gradient',
                            backgroundId: grad.id,
                            colorMode: grad.recommendedMode,
                          })
                        }
                        className={`relative h-14 overflow-hidden app-radius-sm border transition-all ${
                          selected ? 'accent-border ring-2' : divider
                        }`}
                        style={{ backgroundImage: grad.css }}
                        title={grad.name}
                      >
                        <span
                          className={`absolute inset-x-1.5 bottom-1 text-[11px] font-medium truncate ${
                            grad.recommendedMode === 'dark' ? 'text-white/90' : 'text-zinc-900'
                          }`}
                        >
                          {grad.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Solids */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Solid Tones</span>
                <div className="grid grid-cols-6 gap-2">
                  {SOLIDS.map((solid) => {
                    const selected =
                      config.backgroundKind === 'solid' && config.backgroundId === solid.id;
                    return (
                      <button
                        key={solid.id}
                        type="button"
                        onClick={() =>
                          onUpdate({
                            backgroundKind: 'solid',
                            backgroundId: solid.id,
                            colorMode: solid.recommendedMode,
                          })
                        }
                        className={`flex h-10 items-center justify-center app-radius-sm border transition-transform hover:scale-105 ${
                          selected ? 'accent-border ring-2' : divider
                        }`}
                        style={{ backgroundColor: solid.hex }}
                        title={solid.name}
                        aria-label={`Solid background ${solid.name}`}
                      >
                        {selected && (
                          <Check
                            className={`h-3.5 w-3.5 ${
                              solid.recommendedMode === 'dark' ? 'text-white' : 'text-zinc-900'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Upload custom photo or paste URL */}
              <div className={`space-y-3 pt-4 border-t ${divider}`}>
                <span className="text-sm font-medium block">Your Own Image</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex w-full items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium app-radius-sm border transition-colors ${
                    isDark
                      ? 'bg-zinc-900 border-zinc-700 hover:bg-zinc-800 text-zinc-100'
                      : 'bg-zinc-50 border-zinc-300 hover:bg-zinc-100 text-zinc-900'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload photo from device</span>
                </button>

                <form onSubmit={handleApplyUrl} className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className={`pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 ${surface.textMuted}`} />
                    <input
                      type="url"
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder="Paste image URL"
                      className={`w-full pl-8 pr-3 py-2 text-xs app-radius-sm outline-none ${surface.input}`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-medium app-radius-sm accent-bg transition-colors whitespace-nowrap shrink-0"
                  >
                    Apply
                  </button>
                </form>

                {uploadError && (
                  <p className="text-xs text-rose-500">{uploadError}</p>
                )}
              </div>

              {/* Overlay Tuning */}
              <div className={`space-y-4 pt-4 border-t ${divider}`}>
                <span className="text-sm font-medium block">Overlay Adjustments</span>

                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={surface.textSecondary}>Dim / Scrim</span>
                    <span className="font-mono-tabular">{config.overlayDim}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={config.overlayDim}
                    onChange={(e) => onUpdate({ overlayDim: Number(e.target.value) })}
                    className="studio-slider w-full"
                    style={{
                      background: isDark ? '#27272a' : '#e4e4e7',
                    }}
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={surface.textSecondary}>Blur</span>
                    <span className="font-mono-tabular">{config.blur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    value={config.blur}
                    onChange={(e) => onUpdate({ blur: Number(e.target.value) })}
                    className="studio-slider w-full"
                    style={{
                      background: isDark ? '#27272a' : '#e4e4e7',
                    }}
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={surface.textSecondary}>Saturation</span>
                    <span className="font-mono-tabular">{config.saturation}%</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={160}
                    value={config.saturation}
                    onChange={(e) => onUpdate({ saturation: Number(e.target.value) })}
                    className="studio-slider w-full"
                    style={{
                      background: isDark ? '#27272a' : '#e4e4e7',
                    }}
                  />
                </label>

                <div className="flex items-center justify-between pt-1">
                  <span className={`text-xs ${surface.textSecondary}`}>Subtle film grain</span>
                  <button
                    type="button"
                    onClick={() => onUpdate({ grain: !config.grain })}
                    className={`px-3 py-1 text-xs font-medium app-radius-sm border transition-colors ${
                      config.grain
                        ? 'accent-bg border-transparent'
                        : isDark
                          ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
                          : 'bg-zinc-100 border-zinc-300 text-zinc-700'
                    }`}
                  >
                    {config.grain ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </>
          )}

          {section === 'interface' && (
            <>
              {/* Light / Dark Mode */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Appearance</span>
                <div className={`grid grid-cols-2 gap-1.5 p-1 app-radius-sm border ${subtleBg}`}>
                  <button
                    type="button"
                    onClick={() => onUpdate({ colorMode: 'dark' })}
                    className={`flex items-center justify-center gap-2 py-2 text-xs font-medium app-radius-sm transition-colors ${
                      config.colorMode === 'dark'
                        ? 'bg-zinc-800 text-white shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>Dark</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ colorMode: 'light' })}
                    className={`flex items-center justify-center gap-2 py-2 text-xs font-medium app-radius-sm transition-colors ${
                      config.colorMode === 'light'
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Light</span>
                  </button>
                </div>
              </div>

              {/* Interface Style */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Interface Style</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'frosted', label: 'Frosted', hint: 'Glass blur' },
                      { id: 'editorial', label: 'Editorial', hint: 'Solid crisp' },
                      { id: 'minimal', label: 'Minimal', hint: 'Open view' },
                    ] as { id: InterfaceStyle; label: string; hint: string }[]
                  ).map((item) => {
                    const active = config.interfaceStyle === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdate({ interfaceStyle: item.id })}
                        className={`p-3 text-left app-radius-sm border transition-colors ${
                          active
                            ? 'accent-border ring-1 ' +
                              (isDark ? 'bg-zinc-900 text-white' : 'bg-zinc-50 text-zinc-950')
                            : isDark
                              ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                              : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                        }`}
                      >
                        <div className="text-xs font-semibold">{item.label}</div>
                        <div className={`text-[11px] mt-0.5 ${surface.textMuted}`}>{item.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Layout */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Home Layout</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'dashboard', label: 'Dashboard' },
                      { id: 'spotlight', label: 'Spotlight' },
                      { id: 'split', label: 'Split' },
                    ] as { id: LayoutMode; label: string }[]
                  ).map((item) => {
                    const active = config.layoutMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdate({ layoutMode: item.id })}
                        className={`py-2.5 text-xs font-medium app-radius-sm border transition-colors whitespace-nowrap ${
                          active
                            ? 'accent-bg border-transparent'
                            : isDark
                              ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                              : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Accent Color</span>
                <div className="grid grid-cols-3 gap-2">
                  {ACCENTS.map((accent) => {
                    const active = config.accentId === accent.id;
                    return (
                      <button
                        key={accent.id}
                        type="button"
                        onClick={() => onUpdate({ accentId: accent.id })}
                        className={`flex items-center gap-2 px-3 py-2 text-xs font-medium app-radius-sm border transition-colors ${
                          active
                            ? isDark
                              ? 'bg-zinc-900 border-zinc-500 text-white'
                              : 'bg-zinc-100 border-zinc-500 text-zinc-950'
                            : isDark
                              ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                              : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: accent.hex }}
                        />
                        <span className="truncate">{accent.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Typography</span>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_PAIRS.map((fp) => {
                    const active = config.fontPair === fp.id;
                    return (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => onUpdate({ fontPair: fp.id as FontPairId })}
                        className={`p-3 text-left app-radius-sm border transition-colors ${
                          active
                            ? 'accent-border ring-1 ' +
                              (isDark ? 'bg-zinc-900 text-white' : 'bg-zinc-50 text-zinc-950')
                            : isDark
                              ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                              : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                        }`}
                      >
                        <div className="text-sm font-semibold" style={{ fontFamily: fp.display }}>
                          {fp.name}
                        </div>
                        <div className={`text-[11px] mt-0.5 truncate ${surface.textMuted}`}>
                          {fp.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Corners */}
              <div className="space-y-3">
                <span className="text-sm font-medium block">Corner Style</span>
                <div className="grid grid-cols-3 gap-2">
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
                        onClick={() => onUpdate({ radius: item.id })}
                        className={`py-2 text-xs font-medium app-radius-sm border transition-colors ${
                          active
                            ? 'accent-bg border-transparent'
                            : isDark
                              ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                              : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {section === 'identity' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="drawer-display-name" className="text-sm font-medium block">
                  Display Name
                </label>
                <input
                  id="drawer-display-name"
                  type="text"
                  maxLength={32}
                  value={config.displayName}
                  onChange={(e) => onUpdate({ displayName: e.target.value })}
                  placeholder="Chaithu"
                  className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
                />
                <p className={`text-xs ${surface.textMuted}`}>
                  Shown in the top navigation bar, greeting, and browser tab title.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="drawer-subtitle" className="text-sm font-medium block">
                  Subtitle / Focus Line
                </label>
                <input
                  id="drawer-subtitle"
                  type="text"
                  maxLength={60}
                  value={config.subtitle}
                  onChange={(e) => onUpdate({ subtitle: e.target.value })}
                  placeholder="Personal Workspace"
                  className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
                />
              </div>

              <div className={`space-y-3 pt-4 border-t ${divider}`}>
                <span className="text-sm font-medium block">Clock Format</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdate({ clockFormat: '12h' })}
                    className={`py-2 text-xs font-medium app-radius-sm border transition-colors ${
                      config.clockFormat === '12h'
                        ? 'accent-bg border-transparent'
                        : isDark
                          ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                          : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                    }`}
                  >
                    12-hour
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ clockFormat: '24h' })}
                    className={`py-2 text-xs font-medium app-radius-sm border transition-colors ${
                      config.clockFormat === '24h'
                        ? 'accent-bg border-transparent'
                        : isDark
                          ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                          : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                    }`}
                  >
                    24-hour
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className={`text-xs ${surface.textSecondary}`}>Show seconds</span>
                  <button
                    type="button"
                    onClick={() => onUpdate({ showSeconds: !config.showSeconds })}
                    className={`px-3 py-1 text-xs font-medium app-radius-sm border transition-colors ${
                      config.showSeconds
                        ? 'accent-bg border-transparent'
                        : isDark
                          ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
                          : 'bg-zinc-100 border-zinc-300 text-zinc-700'
                    }`}
                  >
                    {config.showSeconds ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'presets' && (
            <div className="space-y-6">
              <form onSubmit={handlePresetSubmit} className="space-y-2.5">
                <label htmlFor="preset-name-input" className="text-sm font-medium block">
                  Save Current Look
                </label>
                <div className="flex gap-2">
                  <input
                    id="preset-name-input"
                    type="text"
                    maxLength={28}
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="e.g. Night Gaming"
                    className={`flex-1 px-3 py-2 text-xs app-radius-sm outline-none ${surface.input}`}
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </button>
                </div>
                {presetNotice && <p className="text-xs accent-text">{presetNotice}</p>}
              </form>

              {savedPresets.length > 0 && (
                <div className="space-y-2.5">
                  <span className="text-sm font-medium block">Your Saved Presets</span>
                  <div className="space-y-2">
                    {savedPresets.map((preset) => (
                      <div
                        key={preset.id}
                        className={`flex items-center justify-between gap-2 p-2.5 app-radius-sm border ${
                          isDark ? 'bg-zinc-900/80 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onApplyPreset(preset)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="text-xs font-semibold truncate">{preset.name}</div>
                          <div className={`text-[11px] ${surface.textMuted}`}>
                            {preset.config.colorMode === 'dark' ? 'Dark' : 'Light'} ·{' '}
                            {preset.config.interfaceStyle} · {preset.savedAt}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePreset(preset.id)}
                          aria-label={`Delete preset ${preset.name}`}
                          className={`p-1.5 app-radius-sm transition-colors ${
                            isDark
                              ? 'text-zinc-400 hover:text-rose-400 hover:bg-zinc-800'
                              : 'text-zinc-500 hover:text-rose-600 hover:bg-zinc-200'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <span className="text-sm font-medium block">Starter Themes</span>
                <div className="space-y-2">
                  {BUILTIN_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyPreset(preset)}
                      className={`flex w-full items-center justify-between gap-3 p-3 app-radius-sm border text-left transition-colors ${
                        isDark
                          ? 'bg-zinc-900/60 border-zinc-800 hover:bg-zinc-900'
                          : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">{preset.name}</div>
                        <div className={`text-[11px] ${surface.textMuted}`}>
                          {preset.config.colorMode === 'dark' ? 'Dark' : 'Light'} ·{' '}
                          {preset.config.interfaceStyle} · {preset.config.fontPair}
                        </div>
                      </div>
                      <ImagePlus className={`h-4 w-4 shrink-0 ${surface.textMuted}`} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer footer */}
        <div className={`flex items-center justify-between px-6 py-3.5 border-t ${divider}`}>
          <button
            type="button"
            onClick={onReset}
            className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
              isDark ? 'text-zinc-400 hover:text-zinc-100' : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset defaults</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};
