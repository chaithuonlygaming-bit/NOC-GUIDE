import React, { useRef, useState } from 'react';
import { Check, Link2, Upload } from 'lucide-react';
import { GRADIENTS, SOLIDS, WALLPAPERS } from '../data/presets';
import { ThemeConfig } from '../types';
import { compressImageFile, getSurfaceClasses } from '../utils/storage';

interface BackgroundViewProps {
  config: ThemeConfig;
  onUpdateConfig: (patch: Partial<ThemeConfig>) => void;
}

export const BackgroundView: React.FC<BackgroundViewProps> = ({
  config,
  onUpdateConfig,
}) => {
  const [urlDraft, setUrlDraft] = useState(config.customImageUrl || '');
  const [error, setError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const surface = getSurfaceClasses(config);
  const isDark = config.colorMode === 'dark';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadStatus(null);
    if (!file.type.startsWith('image/')) {
      setError('Please pick a JPG, PNG, or WebP image.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 1920, 0.82);
      onUpdateConfig({
        backgroundKind: 'custom',
        customImageDataUrl: dataUrl,
        backgroundId: 'custom-upload',
      });
      setUploadStatus(`Applied "${file.name}"`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlDraft.trim();
    if (!cleaned) return;
    setError(null);
    setUploadStatus('Applied custom image URL');
    onUpdateConfig({
      backgroundKind: 'custom',
      customImageDataUrl: null,
      customImageUrl: cleaned,
      backgroundId: 'custom-url',
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}>
            Background Studio
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Pick a wallpaper, gradient, solid tone, or upload any photo of your choice.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Photo</span>
          </button>
        </div>
      </div>

      {/* Live Wallpapers Grid */}
      <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
        <div className="flex items-center justify-between">
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Curated Wallpapers
          </h2>
          <span className={`text-xs ${surface.textMuted}`}>
            Automatically adjusts dark/light contrast
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                className={`group relative aspect-[16/10] overflow-hidden app-radius border text-left transition-transform duration-200 hover:-translate-y-0.5 ${
                  active ? 'accent-border ring-2 ring-offset-0' : surface.border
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
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-semibold text-white">
                      {wp.name}
                    </div>
                    <div className="text-xs text-white/80">
                      {wp.mood} · {wp.recommendedMode === 'dark' ? 'Dark' : 'Light'}
                    </div>
                  </div>
                  {active && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full accent-bg">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Gradients & Solid Tones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className={`lg:col-span-7 p-6 app-radius space-y-4 ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Gradients
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {GRADIENTS.map((grad) => {
              const active =
                config.backgroundKind === 'gradient' && config.backgroundId === grad.id;
              return (
                <button
                  key={grad.id}
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      backgroundKind: 'gradient',
                      backgroundId: grad.id,
                      colorMode: grad.recommendedMode,
                    })
                  }
                  className={`relative h-24 overflow-hidden app-radius-sm border p-3 text-left flex flex-col justify-end transition-transform hover:-translate-y-0.5 ${
                    active ? 'accent-border ring-2' : surface.border
                  }`}
                  style={{ backgroundImage: grad.css }}
                >
                  <div
                    className={`text-sm font-semibold ${
                      grad.recommendedMode === 'dark' ? 'text-white' : 'text-zinc-950'
                    }`}
                  >
                    {grad.name}
                  </div>
                  <div
                    className={`text-[11px] ${
                      grad.recommendedMode === 'dark' ? 'text-white/75' : 'text-zinc-700'
                    }`}
                  >
                    {grad.mood}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className={`lg:col-span-5 p-6 app-radius space-y-4 flex flex-col ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Solid Surfaces
          </h2>
          <div className="grid grid-cols-2 gap-3 flex-1">
            {SOLIDS.map((solid) => {
              const active =
                config.backgroundKind === 'solid' && config.backgroundId === solid.id;
              return (
                <button
                  key={solid.id}
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      backgroundKind: 'solid',
                      backgroundId: solid.id,
                      colorMode: solid.recommendedMode,
                    })
                  }
                  className={`flex items-center justify-between px-4 py-3 app-radius-sm border transition-all ${
                    active ? 'accent-border ring-2' : surface.border
                  }`}
                  style={{ backgroundColor: solid.hex }}
                >
                  <span
                    className={`text-sm font-medium ${
                      solid.recommendedMode === 'dark' ? 'text-white' : 'text-zinc-950'
                    }`}
                  >
                    {solid.name}
                  </span>
                  {active && (
                    <Check
                      className={`h-4 w-4 ${
                        solid.recommendedMode === 'dark' ? 'text-white' : 'text-zinc-950'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Custom Image URL & Overlay Tuning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className={`lg:col-span-6 p-6 app-radius space-y-4 ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Use Image URL
          </h2>
          <p className={`text-xs ${surface.textMuted}`}>
            Paste a direct link to any wallpaper image, or upload one from your device above.
          </p>
          <form onSubmit={handleApplyUrl} className="flex gap-2">
            <div className="relative flex-1">
              <Link2 className={`pointer-events-none absolute left-3 top-3 h-4 w-4 ${surface.textMuted}`} />
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://example.com/wallpaper.jpg"
                className={`w-full pl-9 pr-3 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 text-sm font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
            >
              Apply
            </button>
          </form>
          {uploadStatus && <p className="text-xs accent-text">{uploadStatus}</p>}
          {error && <p className="text-xs text-rose-500">{error}</p>}
        </section>

        <section className={`lg:col-span-6 p-6 app-radius space-y-4 ${surface.panel}`}>
          <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
            Fine-Tune Backdrop
          </h2>
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <div className={`flex justify-between text-xs ${surface.textSecondary}`}>
                <span>Overlay Dim</span>
                <span className="font-mono-tabular">{config.overlayDim}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                value={config.overlayDim}
                onChange={(e) => onUpdateConfig({ overlayDim: Number(e.target.value) })}
                className="studio-slider w-full"
                style={{ background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.16)' }}
              />
            </label>
            <label className="block space-y-1.5">
              <div className={`flex justify-between text-xs ${surface.textSecondary}`}>
                <span>Background Blur</span>
                <span className="font-mono-tabular">{config.blur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                value={config.blur}
                onChange={(e) => onUpdateConfig({ blur: Number(e.target.value) })}
                className="studio-slider w-full"
                style={{ background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.16)' }}
              />
            </label>
            <label className="block space-y-1.5">
              <div className={`flex justify-between text-xs ${surface.textSecondary}`}>
                <span>Color Saturation</span>
                <span className="font-mono-tabular">{config.saturation}%</span>
              </div>
              <input
                type="range"
                min={40}
                max={160}
                value={config.saturation}
                onChange={(e) => onUpdateConfig({ saturation: Number(e.target.value) })}
                className="studio-slider w-full"
                style={{ background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.16)' }}
              />
            </label>
            <div className="flex items-center justify-between pt-1">
              <span className={`text-xs ${surface.textSecondary}`}>Subtle film grain texture</span>
              <button
                type="button"
                onClick={() => onUpdateConfig({ grain: !config.grain })}
                className={`px-3.5 py-1.5 text-xs font-medium app-radius-sm border transition-colors ${
                  config.grain
                    ? 'accent-bg border-transparent'
                    : `${surface.panelMuted} ${surface.textPrimary}`
                }`}
              >
                {config.grain ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
