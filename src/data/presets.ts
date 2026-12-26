import {
  AccentOption,
  FontPairOption,
  GradientOption,
  QuickLink,
  SavedPreset,
  SolidOption,
  TaskItem,
  ThemeConfig,
  WallpaperOption,
} from '../types';

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: 'alpine-dusk',
    name: 'Alpine Dusk',
    mood: 'Calm blue-hour mountains',
    src: '/src/assets/images/bg_alpine_dusk_1798093595433.jpg',
    recommendedMode: 'dark',
    fallbackGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 55%, #3b4252 100%)',
  },
  {
    id: 'obsidian-desk',
    name: 'Walnut Desk',
    mood: 'Warm studio gaming setup',
    src: '/src/assets/images/bg_obsidian_desk_1798093599950.jpg',
    recommendedMode: 'dark',
    fallbackGradient: 'linear-gradient(135deg, #17120e 0%, #2c2119 60%, #141414 100%)',
  },
  {
    id: 'minimal-studio',
    name: 'Sunlit Studio',
    mood: 'Warm concrete and oak',
    src: '/src/assets/images/bg_minimal_studio_1798093599580.jpg',
    recommendedMode: 'light',
    fallbackGradient: 'linear-gradient(135deg, #e7e2d9 0%, #d2c8ba 55%, #b8ab9a 100%)',
  },
  {
    id: 'ocean-horizon',
    name: 'Ocean Horizon',
    mood: 'Still twilight water',
    src: '/src/assets/images/bg_ocean_horizon_1798093599516.jpg',
    recommendedMode: 'dark',
    fallbackGradient: 'linear-gradient(135deg, #1b2838 0%, #4b5d6b 52%, #c99c84 100%)',
  },
  {
    id: 'forest-mist',
    name: 'Cedar Mist',
    mood: 'Quiet morning evergreens',
    src: '/src/assets/images/bg_forest_mist_1798093599960.jpg',
    recommendedMode: 'dark',
    fallbackGradient: 'linear-gradient(135deg, #0f1c16 0%, #1f3328 55%, #3c4f44 100%)',
  },
  {
    id: 'abstract-waves',
    name: 'Obsidian Waves',
    mood: 'Sculpted matte graphite',
    src: '/src/assets/images/bg_abstract_waves_1798093598493.jpg',
    recommendedMode: 'dark',
    fallbackGradient: 'linear-gradient(135deg, #0a0a0c 0%, #1e2026 55%, #0f1014 100%)',
  },
];

export const GRADIENTS: GradientOption[] = [
  {
    id: 'slate-dusk',
    name: 'Executive Navy',
    mood: 'Deep corporate navy & steel blue',
    css: 'radial-gradient(ellipse 80% 50% at 50% -15%, rgba(59, 130, 246, 0.22), transparent 65%), linear-gradient(160deg, #0b192c 0%, #102a43 52%, #0d2137 100%)',
    recommendedMode: 'dark',
  },
  {
    id: 'deep-pine',
    name: 'Deep Pine',
    mood: 'Grounded dark forest',
    css: 'linear-gradient(140deg, #07120e 0%, #113026 55%, #162421 100%)',
    recommendedMode: 'dark',
  },
  {
    id: 'warm-ember',
    name: 'Warm Ember',
    mood: 'Charcoal and subtle bronze',
    css: 'linear-gradient(145deg, #111010 0%, #271b16 55%, #3a2318 100%)',
    recommendedMode: 'dark',
  },
  {
    id: 'arctic-paper',
    name: 'Executive Slate',
    mood: 'Clean corporate light slate',
    css: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 55%, #e6edf5 100%)',
    recommendedMode: 'light',
  },
  {
    id: 'morning-linen',
    name: 'Morning Linen',
    mood: 'Soft daylight neutral',
    css: 'linear-gradient(135deg, #f7f5f2 0%, #ede8e0 55%, #e3dcd2 100%)',
    recommendedMode: 'light',
  },
  {
    id: 'steel-mist',
    name: 'Steel Mist',
    mood: 'Cool diffused silver',
    css: 'linear-gradient(135deg, #cbd5e1 0%, #e2e8f0 50%, #f1f5f9 100%)',
    recommendedMode: 'light',
  },
];

export const SOLIDS: SolidOption[] = [
  { id: 'obsidian', name: 'Obsidian', hex: '#09090b', recommendedMode: 'dark' },
  { id: 'night-slate', name: 'Night Slate', hex: '#0f172a', recommendedMode: 'dark' },
  { id: 'graphite', name: 'Graphite', hex: '#18181b', recommendedMode: 'dark' },
  { id: 'pure-white', name: 'Pure White', hex: '#ffffff', recommendedMode: 'light' },
  { id: 'soft-chalk', name: 'Soft Chalk', hex: '#f4f4f5', recommendedMode: 'light' },
  { id: 'warm-stone', name: 'Warm Stone', hex: '#f5f2ed', recommendedMode: 'light' },
];

export const ACCENTS: AccentOption[] = [
  { id: 'cobalt', name: 'Cobalt', hex: '#2563eb', hoverHex: '#1d4ed8', fgHex: '#ffffff' },
  { id: 'emerald', name: 'Emerald', hex: '#059669', hoverHex: '#047857', fgHex: '#ffffff' },
  { id: 'amber', name: 'Amber', hex: '#d97706', hoverHex: '#b45309', fgHex: '#ffffff' },
  { id: 'crimson', name: 'Crimson', hex: '#e11d48', hoverHex: '#be123c', fgHex: '#ffffff' },
  { id: 'copper', name: 'Copper', hex: '#c2410c', hoverHex: '#9a3412', fgHex: '#ffffff' },
  { id: 'slate', name: 'Monochrome', hex: '#52525b', hoverHex: '#3f3f46', fgHex: '#ffffff' },
];

export const FONT_PAIRS: FontPairOption[] = [
  {
    id: 'modern',
    name: 'Modern',
    description: 'Outfit & Plus Jakarta Sans',
    display: "'Outfit', system-ui, sans-serif",
    body: "'Plus Jakarta Sans', system-ui, sans-serif",
    sample: 'Balanced & contemporary',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Fraunces & DM Sans',
    display: "'Fraunces', Georgia, serif",
    body: "'DM Sans', system-ui, sans-serif",
    sample: 'Refined literary serif',
  },
  {
    id: 'clean',
    name: 'Clean',
    description: 'Manrope & Public Sans',
    display: "'Manrope', system-ui, sans-serif",
    body: "'Public Sans', system-ui, sans-serif",
    sample: 'Crisp studio utility',
  },
  {
    id: 'condensed',
    name: 'Bold',
    description: 'Archivo & Plus Jakarta Sans',
    display: "'Archivo', system-ui, sans-serif",
    body: "'Plus Jakarta Sans', system-ui, sans-serif",
    sample: 'Sharp & athletic structure',
  },
];

export const DEFAULT_CONFIG: ThemeConfig = {
  displayName: 'Chaithu',
  subtitle: 'Public Compliance Advisory',
  colorMode: 'dark',
  interfaceStyle: 'editorial',
  layoutMode: 'dashboard',
  fontPair: 'modern',
  radius: 'soft',
  accentId: 'cobalt',
  backgroundKind: 'gradient',
  backgroundId: 'slate-dusk',
  customImageDataUrl: null,
  customImageUrl: '',
  overlayDim: 0,
  blur: 0,
  saturation: 100,
  grain: false,
  clockFormat: '12h',
  showSeconds: false,
};

export const DEFAULT_LINKS: QuickLink[] = [
  { id: 'link-1', label: 'YouTube', url: 'https://www.youtube.com', category: 'Media' },
  { id: 'link-2', label: 'Twitch', url: 'https://www.twitch.tv', category: 'Gaming' },
  { id: 'link-3', label: 'Steam', url: 'https://store.steampowered.com', category: 'Gaming' },
  { id: 'link-4', label: 'Discord', url: 'https://discord.com/app', category: 'Social' },
  { id: 'link-5', label: 'GitHub', url: 'https://github.com', category: 'Work' },
  { id: 'link-6', label: 'Gmail', url: 'https://mail.google.com', category: 'Mail' },
];

export const DEFAULT_TASKS: TaskItem[] = [
  { id: 'task-1', title: 'Pick a favorite background wallpaper or upload your own', done: false, createdAt: 'Today' },
  { id: 'task-2', title: 'Try Frosted, Editorial, or Minimal interface styles', done: false, createdAt: 'Today' },
  { id: 'task-3', title: 'Save your preferred look as a personal preset', done: false, createdAt: 'Today' },
];

export const DEFAULT_NOTES = `Welcome, Chaithu.

Use this space for quick ideas, game notes, setup tweaks, or daily reminders. Everything you write and every background or interface choice saves automatically in your browser.`;

export const BUILTIN_PRESETS: SavedPreset[] = [
  {
    id: 'preset-alpine',
    name: 'Executive Navy',
    savedAt: 'Default',
    config: { ...DEFAULT_CONFIG },
  },
  {
    id: 'preset-desk',
    name: 'Warm Desk',
    savedAt: 'Built-in',
    config: {
      ...DEFAULT_CONFIG,
      backgroundKind: 'wallpaper',
      backgroundId: 'obsidian-desk',
      accentId: 'amber',
      interfaceStyle: 'frosted',
      fontPair: 'condensed',
      overlayDim: 45,
      blur: 2,
    },
  },
  {
    id: 'preset-daylight',
    name: 'Sunlit Minimal',
    savedAt: 'Built-in',
    config: {
      ...DEFAULT_CONFIG,
      colorMode: 'light',
      backgroundKind: 'wallpaper',
      backgroundId: 'minimal-studio',
      accentId: 'copper',
      interfaceStyle: 'editorial',
      fontPair: 'editorial',
      layoutMode: 'spotlight',
      overlayDim: 30,
      blur: 0,
      grain: false,
    },
  },
  {
    id: 'preset-waves',
    name: 'Graphite Clean',
    savedAt: 'Built-in',
    config: {
      ...DEFAULT_CONFIG,
      colorMode: 'dark',
      backgroundKind: 'wallpaper',
      backgroundId: 'abstract-waves',
      accentId: 'slate',
      interfaceStyle: 'minimal',
      fontPair: 'clean',
      radius: 'sharp',
      overlayDim: 32,
      blur: 0,
      grain: true,
    },
  },
];
