import React, { useEffect, useState } from 'react';
import { GRADIENTS, SOLIDS, WALLPAPERS } from '../data/presets';
import { ThemeConfig } from '../types';

interface BackgroundLayerProps {
  config: ThemeConfig;
}

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ config }) => {
  const [imageError, setImageError] = useState(false);

  const activeWallpaper = WALLPAPERS.find((w) => w.id === config.backgroundId) ?? WALLPAPERS[0];
  const activeGradient = GRADIENTS.find((g) => g.id === config.backgroundId) ?? GRADIENTS[0];
  const activeSolid = SOLIDS.find((s) => s.id === config.backgroundId) ?? SOLIDS[0];

  const imageSrc =
    config.backgroundKind === 'wallpaper'
      ? activeWallpaper.src
      : config.backgroundKind === 'custom'
        ? config.customImageDataUrl || config.customImageUrl || null
        : null;

  useEffect(() => {
    setImageError(false);
  }, [imageSrc]);

  const fallbackBg =
    config.backgroundKind === 'wallpaper'
      ? activeWallpaper.fallbackGradient
      : config.colorMode === 'dark'
        ? 'linear-gradient(135deg, #09090b 0%, #18181b 100%)'
        : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)';

  const scrimColor =
    config.colorMode === 'dark'
      ? `rgba(5, 7, 12, ${config.overlayDim / 100})`
      : `rgba(248, 249, 251, ${config.overlayDim / 100})`;

  const filterValue =
    config.blur > 0 || config.saturation !== 100
      ? `blur(${config.blur}px) saturate(${config.saturation}%)`
      : 'none';

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Base solid or gradient background */}
      {config.backgroundKind === 'solid' && (
        <div
          className="absolute inset-0 transition-colors duration-300"
          style={{ backgroundColor: activeSolid.hex }}
        />
      )}

      {config.backgroundKind === 'gradient' && (
        <div
          className="absolute inset-0 transition-all duration-300"
          style={{
            backgroundImage: activeGradient.css,
            filter: config.saturation !== 100 ? `saturate(${config.saturation}%)` : 'none',
          }}
        />
      )}

      {/* Image / Custom photo layer with fallback gradient */}
      {(config.backgroundKind === 'wallpaper' || config.backgroundKind === 'custom') && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{ backgroundImage: fallbackBg }}
        >
          {imageSrc && !imageError && (
            <img
              src={imageSrc}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover transition-transform duration-500 will-change-transform"
              style={{
                filter: filterValue,
                transform: config.blur > 0 ? 'scale(1.06)' : 'scale(1)',
              }}
            />
          )}
        </div>
      )}

      {/* Measured contrast scrim adapting to light/dark mode */}
      <div
        className="absolute inset-0 transition-colors duration-200"
        style={{ backgroundColor: scrimColor }}
      />

      {/* Subtle directional vignette for legibility */}
      {config.colorMode === 'dark' ? (
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/45" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/10" />
      )}

      {/* Optional film grain texture */}
      {config.grain && (
        <div
          className={`grain-overlay absolute inset-0 ${
            config.colorMode === 'dark' ? 'opacity-[0.07]' : 'opacity-[0.04]'
          }`}
        />
      )}
    </div>
  );
};
