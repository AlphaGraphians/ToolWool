import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles, X, BookOpen, Copy, Check,
  ChevronDown, LayoutGrid, Shuffle, Wand2, Download,
  RotateCcw, ArrowUpRight, History,
  Settings2, PanelLeftClose, PanelLeftOpen,
  Layers, Camera, Palette, Sun, Moon, Link2, RefreshCw,
  Upload, Sliders, Play, Pause, FileText, Eraser, Hand
} from 'lucide-react';

// ─── TYPES ────────────────────────────────────────────────────────────────────
type EngineId = keyof typeof ENGINES;
type ViewMode = 'canvas' | 'textart';
type OverlayMode = 'none' | 'blueprint' | 'scanlines' | 'glitch';
type BrushMode = 'pan' | 'keep';

interface HistoryEntry {
  id: string;
  engineName: string;
  engineId: EngineId;
  summary: string;
  textSnapshot: string;
  timestamp: Date;
  resLabel: string;
}

// ─── ENGINE DEFINITIONS ───────────────────────────────────────────────────────
const ENGINES = {
  sextant: {
    name: 'Sextant Sub-Pixel',
    badge: 'TXT',
    category: 'Photoreal TXT',
    accentColor: '#38bdf8',
    supportsText: true,
    tip: 'Sub-pixel quadrant glyphs deliver high detail in exported .TXT art and dark/gold renders.',
    detail: 96,
    speed: 88,
  },
  halfblock: {
    name: 'Half-Block HD',
    badge: 'TXT',
    category: '2x Vertical TXT',
    accentColor: '#22c55e',
    supportsText: true,
    tip: 'Pairs top/bottom block characters for clean vertical resolution and compact text buffers.',
    detail: 92,
    speed: 92,
  },
  braille: {
    name: 'Braille Art',
    badge: 'TXT',
    category: '8-Dot Unicode',
    accentColor: '#a855f7',
    supportsText: true,
    tip: 'Uses 8-dot Unicode Braille cells for fine monochrome or tinted dot-matrix text output.',
    detail: 94,
    speed: 85,
  },
  edgeglyph: {
    name: 'Edge Ink Glyphs',
    badge: 'TXT',
    category: 'Directional TXT',
    accentColor: '#f59e0b',
    supportsText: true,
    tip: 'Detects edge angles using Sobel gradients and maps contours to directional line characters.',
    detail: 90,
    speed: 82,
  },
  ascii: {
    name: 'ASCII Matrix',
    badge: 'TXT',
    category: 'Character Ramp',
    accentColor: '#06b6d4',
    supportsText: true,
    tip: 'Maps luminance across configurable character ramps from dense blocks to light punctuation.',
    detail: 86,
    speed: 94,
  },
  matrixrain: {
    name: 'Cyber Rain',
    badge: 'TXT',
    category: 'Katakana Code',
    accentColor: '#10b981',
    supportsText: true,
    tip: 'Renders subjects through half-width Katakana and numeric glyphs with a matrix aesthetic.',
    detail: 84,
    speed: 91,
  },
  blueprint: {
    name: 'Wireframe Edge',
    badge: 'FX',
    category: 'Edge CAD',
    accentColor: '#60a5fa',
    supportsText: false,
    tip: 'Extracts structural edges for clean technical linework or dual-engine overlay blending.',
    detail: 89,
    speed: 86,
  },
  thermal: {
    name: 'Thermal Map',
    badge: 'FX',
    category: 'Heatmap',
    accentColor: '#f97316',
    supportsText: false,
    tip: 'Translates brightness levels into deep cool shadows, mid-tones, and bright thermal highlights.',
    detail: 85,
    speed: 95,
  },
  glitch: {
    name: 'Glitch Scan',
    badge: 'FX',
    category: 'Signal Shift',
    accentColor: '#f43f5e',
    supportsText: false,
    tip: 'Applies horizontal scan-line displacement and RGB channel offset; enable Motion for live drift.',
    detail: 82,
    speed: 90,
  },
  scanlines: {
    name: 'CRT Scanlines',
    badge: 'FX',
    category: 'Broadcast',
    accentColor: '#eab308',
    supportsText: false,
    tip: 'Adds horizontal CRT scanline attenuation for classic broadcast and monitor styling.',
    detail: 80,
    speed: 96,
  },
  posterize: {
    name: 'Posterize Bands',
    badge: 'FX',
    category: 'Duotone',
    accentColor: '#c084fc',
    supportsText: false,
    tip: 'Quantizes tonal gradations into distinct stepped bands—pair with Duotone for bold contrast.',
    detail: 78,
    speed: 95,
  },
  stipple: {
    name: 'Stipple Dot',
    badge: 'FX',
    category: 'Engraving',
    accentColor: '#cbd5e1',
    supportsText: false,
    tip: 'Converts tonal density into radial dot clusters resembling ink engraving and print halftone.',
    detail: 87,
    speed: 89,
  },
  solarize: {
    name: 'Solarize Film',
    badge: 'FX',
    category: 'Sabattier',
    accentColor: '#fbbf24',
    supportsText: false,
    tip: 'Inverts highlights above midpoint luminance for a Sabattier darkroom look.',
    detail: 83,
    speed: 95,
  },
} as const;

const SWATCHES = [
  '#c5a059', '#38bdf8', '#22c55e', '#f59e0b',
  '#f43f5e', '#a855f7', '#06b6d4', '#eab308',
  '#ec4899', '#14b8a6', '#f97316', '#84cc16',
  '#6366f1', '#e11d48', '#34d399', '#f8fafc',
];

const CHAR_RAMPS: Record<string, string> = {
  ultra70: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
  standard: '@%#*+=-:. ',
  blocks: '█▓▒░ ',
  geometric: '◆◈◉●○· ',
  binary: '1010/. ',
};

const QUAD_GLYPHS = [
  ' ', '▘', '▝', '▀',
  '▖', '▌', '▞', '▛',
  '▗', '▚', '▐', '▜',
  '▄', '▙', '▟', '█',
];

const BRAILLE_BITS = [0x01, 0x02, 0x04, 0x40, 0x08, 0x10, 0x20, 0x80];

interface StylePreset {
  name: string;
  icon: string;
  desc: string;
  engine: EngineId;
  color: string;
  shadowColor: string;
  duotone: boolean;
  density: number;
  contrast: number;
  bias: number;
  overlay: OverlayMode;
  overlayOpacity: number;
  cutoutGate: number;
  ramp: string;
}

const STYLE_PRESETS: StylePreset[] = [
  {
    name: 'Sextant Gold Matrix',
    icon: '✨',
    desc: 'High-detail sub-pixel text art in warm gold ink',
    engine: 'sextant',
    color: '#c5a059',
    shadowColor: '#061a14',
    duotone: true,
    density: 124,
    contrast: 1.3,
    bias: 0,
    overlay: 'none',
    overlayOpacity: 35,
    cutoutGate: 0,
    ramp: 'ultra70',
  },
  {
    name: 'Cyan Sub-Pixel HUD',
    icon: '💠',
    desc: 'Crisp cyan quadrant glyphs with wireframe edge blend',
    engine: 'sextant',
    color: '#38bdf8',
    shadowColor: '#07111f',
    duotone: true,
    density: 118,
    contrast: 1.25,
    bias: 5,
    overlay: 'blueprint',
    overlayOpacity: 28,
    cutoutGate: 0,
    ramp: 'ultra70',
  },
  {
    name: 'Half-Block Portrait',
    icon: '🧱',
    desc: 'Balanced 2x vertical block shading for portraits',
    engine: 'halfblock',
    color: '#22c55e',
    shadowColor: '#05160d',
    duotone: true,
    density: 112,
    contrast: 1.2,
    bias: 0,
    overlay: 'none',
    overlayOpacity: 30,
    cutoutGate: 5,
    ramp: 'blocks',
  },
  {
    name: 'Braille Engraving',
    icon: '⠿',
    desc: '8-dot Unicode Braille texture with high contrast',
    engine: 'braille',
    color: '#a855f7',
    shadowColor: '#090612',
    duotone: true,
    density: 108,
    contrast: 1.45,
    bias: 8,
    overlay: 'none',
    overlayOpacity: 25,
    cutoutGate: 0,
    ramp: 'standard',
  },
  {
    name: 'Directional Ink Sketch',
    icon: '✒️',
    desc: 'Edge-oriented glyphs tracing contours and folds',
    engine: 'edgeglyph',
    color: '#f59e0b',
    shadowColor: '#080a0f',
    duotone: false,
    density: 120,
    contrast: 1.35,
    bias: 0,
    overlay: 'none',
    overlayOpacity: 30,
    cutoutGate: 0,
    ramp: 'ultra70',
  },
  {
    name: 'Cyber Katakana Stream',
    icon: '🌧️',
    desc: 'Katakana & numeric matrix text with subtle scanlines',
    engine: 'matrixrain',
    color: '#10b981',
    shadowColor: '#030d0a',
    duotone: true,
    density: 104,
    contrast: 1.25,
    bias: 0,
    overlay: 'scanlines',
    overlayOpacity: 24,
    cutoutGate: 0,
    ramp: 'binary',
  },
  {
    name: 'Thermal Vision',
    icon: '🔥',
    desc: 'False-color thermal heatmap across tonal ranges',
    engine: 'thermal',
    color: '#f97316',
    shadowColor: '#070a14',
    duotone: false,
    density: 110,
    contrast: 1.2,
    bias: 0,
    overlay: 'none',
    overlayOpacity: 35,
    cutoutGate: 0,
    ramp: 'standard',
  },
  {
    name: 'Signal Glitch Drift',
    icon: '⚡',
    desc: 'Horizontal scan offset and RGB split for motion',
    engine: 'glitch',
    color: '#f43f5e',
    shadowColor: '#08060c',
    duotone: true,
    density: 115,
    contrast: 1.3,
    bias: 0,
    overlay: 'scanlines',
    overlayOpacity: 35,
    cutoutGate: 0,
    ramp: 'standard',
  },
];

const GUIDE_EN = [
  {
    icon: '🧪',
    title: 'Local Browser Transmutation',
    content: 'Pocket Alchemist Pro processes images locally in your browser using HTML5 Canvas and Unicode glyph engines—no files are uploaded to external servers.',
  },
  {
    icon: '🔗',
    title: 'Smart Engine & Export Workflow',
    content: null,
    weights: [
      { tag: 'Text Engines', desc: 'Sextant Sub-Pixel, Half-Block HD, Braille Art, Edge Ink, ASCII Matrix, and Cyber Rain generate copyable & downloadable .TXT art' },
      { tag: 'Split & Keep Orig Brush', desc: 'Drag the split handle to compare with the original, or paint Keep Orig in FX mode to preserve facial or key details' },
      { tag: 'Presets & Slots S1–S3', desc: 'Save parameter combinations into S1–S3 or pick a Style Preset for instant one-click configurations' },
    ],
  },
];

const GUIDE_UR = [
  {
    icon: '🧪',
    title: 'لوکل براؤزر ٹرانس میوٹیشن',
    content: 'Pocket Alchemist Pro تصاویر کو براہِ راست آپ کے براؤزر میں HTML5 Canvas اور Unicode انجنز سے پروسیس کرتا ہے—کوئی تصویر کسی بیرونی سرور پر نہیں بھیجی جاتی۔',
  },
  {
    icon: '🔗',
    title: 'اسمارٹ انجن اور ایکسپورٹ طریقہ',
    content: null,
    weights: [
      { tag: 'Text Engines', desc: 'Sextant Sub-Pixel، Half-Block HD، Braille Art، Edge Ink، ASCII Matrix اور Cyber Rain سے .TXT ٹیکسٹ آرٹ بنتا ہے' },
      { tag: 'Split & Keep Orig Brush', desc: 'اسپلٹ ہینڈل کھینچ کر اصل تصویر دیکھیں یا FX ٹیب میں Keep Orig برش سے اہم حصے اصل حالت میں رکھیں' },
      { tag: 'Presets & Slots S1–S3', desc: 'اپنی پسندیدہ سیٹنگز S1–S3 سلاٹس میں محفوظ کریں یا Style Presets سے ایک کلک میں اسٹائل لگائیں' },
    ],
  },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function hexToRgb(hex: string) {
  const clean = (hex || '#c5a059').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return { r: 197, g: 160, b: 89 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex(r: number, g: number, b: number) {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────
function StatBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${value}%`, backgroundColor: color }}
      />
    </div>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="text-[8px] font-black px-1.5 py-0.5 rounded-full text-white uppercase tracking-wider"
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  );
}

interface SelectFieldProps {
  label: string;
  icon?: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  accent?: string;
  disabled?: boolean;
}

function SelectField({
  label,
  icon,
  value,
  onChange,
  options,
  accent = '#c5a059',
  disabled = false,
}: SelectFieldProps) {
  return (
    <div className={`space-y-1.5 transition-opacity ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
      <label
        className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest opacity-75"
        style={{ color: accent }}
      >
        {icon && <span className="w-3 h-3">{icon}</span>}
        {label}
      </label>
      <div className="relative">
        <select
          value={value}
          disabled={disabled}
          onChange={e => onChange(e.target.value)}
          className="w-full rounded-lg px-3 py-2.5 text-[11px] font-medium outline-none cursor-pointer appearance-none pr-7 transition-all border"
          style={{
            background: 'rgba(0,0,0,0.25)',
            borderColor: 'rgba(197,160,89,0.2)',
            color: 'inherit',
          }}
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value} style={{ background: '#1a1a2e', color: '#e2e8f0' }}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none"
          style={{ color: accent }}
        />
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
interface PocketAlchemistProps {
  onClose?: () => void;
  standalone?: boolean;
}

export default function PocketAlchemist({ onClose, standalone = false }: PocketAlchemistProps) {
  const [isDark, setIsDark] = useState(true);
  useEffect(() => {
    if (standalone) {
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [isDark, standalone]);

  // ── Core Transmutation State ───────────────────────────────────────────────
  const [selectedEngine, setSelectedEngine] = useState<EngineId>('sextant');
  const [overlayEngine, setOverlayEngine] = useState<OverlayMode>('none');
  const [overlayOpacity] = useState(32);
  const [autoSync, setAutoSync] = useState(true);

  const [inkColor, setInkColor] = useState('#c5a059');
  const [shadowColor, setShadowColor] = useState('#061a14');
  const [duotone, setDuotone] = useState(true);

  const [density, setDensity] = useState(116);
  const [contrast, setContrast] = useState(1.25);
  const [bias, setBias] = useState(0);
  const [fxIntensity, setFxIntensity] = useState(35);
  const [splitPct, setSplitPct] = useState(50);
  const [cutoutGate, setCutoutGate] = useState(0);
  const [rampKey, setRampKey] = useState('ultra70');
  const [invertTone, setInvertTone] = useState(false);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [animating, setAnimating] = useState(false);
  const [brushMode, setBrushMode] = useState<BrushMode>('pan');
  const [brushSize] = useState(36);
  const [stampEnabled] = useState(true);
  const [hudReticle] = useState(false);
  const [stampText, setStampText] = useState('TOOLWOOL // POCKET ALCHEMIST PRO');

  // ── Output & View State ────────────────────────────────────────────────────
  const [viewMode, setViewMode] = useState<ViewMode>('canvas');
  const [textBuffer, setTextBuffer] = useState('');
  const [copiedText, setCopiedText] = useState(false);
  const [renderMs, setRenderMs] = useState('0.0');
  const [resLabel, setResLabel] = useState('720 x 720');
  const [sourceName, setSourceName] = useState('Sample Studio Portrait');

  // ── UI State ───────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'info' | 'warn' } | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [guideLang, setGuideLang] = useState<'en' | 'ur'>('en');
  const [activeTab, setActiveTab] = useState<'build' | 'presets' | 'history'>('build');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [presetSearch, setPresetSearch] = useState('');

  // ── Canvas Refs ────────────────────────────────────────────────────────────
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const layerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasShellRef = useRef<HTMLDivElement | null>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const hasCustomImageRef = useRef(false);
  const phaseRef = useRef(0);
  const draggingSplitRef = useRef(false);
  const paintingMaskRef = useRef(false);
  const panningRef = useRef(false);
  const panOriginRef = useRef({ x: 0, y: 0 });

  const engineObj = ENGINES[selectedEngine];

  const showToast = useCallback((msg: string, type: 'success' | 'info' | 'warn' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2400);
  }, []);

  const ensureBuffers = useCallback(() => {
    if (!origCanvasRef.current) origCanvasRef.current = document.createElement('canvas');
    if (!workCanvasRef.current) workCanvasRef.current = document.createElement('canvas');
    if (!layerCanvasRef.current) layerCanvasRef.current = document.createElement('canvas');
    if (!maskCanvasRef.current) {
      const mc = document.createElement('canvas');
      mc.width = 900;
      mc.height = 900;
      maskCanvasRef.current = mc;
    }
  }, []);

  const tuneLum = useCallback(
    (r: number, g: number, b: number) => {
      let lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lum = (lum - 128) * contrast + 128 + bias;
      lum = Math.max(0, Math.min(255, lum));
      if (cutoutGate > 0 && lum < (cutoutGate / 100) * 255) lum = 0;
      if (invertTone) lum = 255 - lum;
      return lum;
    },
    [contrast, bias, cutoutGate, invertTone]
  );

  const sampleResized = useCallback((cols: number, rows: number) => {
    const orig = origCanvasRef.current;
    const work = workCanvasRef.current;
    if (!orig || !work) return new Uint8ClampedArray(cols * rows * 4);
    work.width = cols;
    work.height = rows;
    const wCtx = work.getContext('2d', { willReadFrequently: true });
    if (!wCtx) return new Uint8ClampedArray(cols * rows * 4);
    wCtx.clearRect(0, 0, cols, rows);
    wCtx.drawImage(orig, 0, 0, cols, rows);
    return wCtx.getImageData(0, 0, cols, rows).data;
  }, []);

  const executeEngine = useCallback(
    (
      engId: EngineId,
      tCtx: CanvasRenderingContext2D,
      W: number,
      H: number,
      src: Uint8ClampedArray,
      hiRgb: { r: number; g: number; b: number },
      loRgb: { r: number; g: number; b: number },
      collectText: boolean
    ) => {
      const toneOf = (norm: number) => {
        if (!duotone) {
          return rgbToHex(norm * hiRgb.r, norm * hiRgb.g, norm * hiRgb.b);
        }
        return rgbToHex(
          loRgb.r + norm * (hiRgb.r - loRgb.r),
          loRgb.g + norm * (hiRgb.g - loRgb.g),
          loRgb.b + norm * (hiRgb.b - loRgb.b)
        );
      };

      if (engId === 'sextant') {
        const cols = Math.max(40, Math.min(180, density));
        const rows = Math.max(20, Math.floor((H / W) * cols * 0.56));
        const pxW = cols * 2;
        const pxH = rows * 2;
        const d = sampleResized(pxW, pxH);
        tCtx.fillStyle = rgbToHex(loRgb.r, loRgb.g, loRgb.b);
        tCtx.fillRect(0, 0, W, H);
        const cw = W / cols;
        const ch = H / rows;
        tCtx.font = `700 ${Math.ceil(ch * 1.02)}px monospace`;
        tCtx.textBaseline = 'top';
        const lines: string[] = [];
        for (let r = 0; r < rows; r++) {
          let line = '';
          for (let c = 0; c < cols; c++) {
            const i00 = (r * 2 * pxW + c * 2) * 4;
            const i10 = (r * 2 * pxW + c * 2 + 1) * 4;
            const i01 = ((r * 2 + 1) * pxW + c * 2) * 4;
            const i11 = ((r * 2 + 1) * pxW + c * 2 + 1) * 4;
            const l00 = tuneLum(d[i00], d[i00 + 1], d[i00 + 2]);
            const l10 = tuneLum(d[i10], d[i10 + 1], d[i10 + 2]);
            const l01 = tuneLum(d[i01], d[i01 + 1], d[i01 + 2]);
            const l11 = tuneLum(d[i11], d[i11 + 1], d[i11 + 2]);
            const avg = (l00 + l10 + l01 + l11) * 0.25;
            const dither = (((r * 3 + c * 5) & 7) - 3.5) * 9;
            const thresh = 118 + dither;
            let mask = 0;
            if (l00 > thresh) mask |= 1;
            if (l10 > thresh) mask |= 2;
            if (l01 > thresh) mask |= 4;
            if (l11 > thresh) mask |= 8;
            const glyph = QUAD_GLYPHS[mask];
            line += glyph;
            const hexC = toneOf(0.2 + (avg / 255) * 0.8);
            if (glyph !== ' ') {
              tCtx.fillStyle = hexC;
              tCtx.fillText(glyph, c * cw, r * ch);
            }
          }
          lines.push(line);
        }
        if (collectText) setTextBuffer(lines.join('\n'));
        return;
      }

      if (engId === 'halfblock') {
        const cols = Math.max(40, Math.min(185, density));
        const rows = Math.max(20, Math.floor((H / W) * cols * 0.56));
        const pxW = cols;
        const pxH = rows * 2;
        const d = sampleResized(pxW, pxH);
        tCtx.fillStyle = rgbToHex(loRgb.r, loRgb.g, loRgb.b);
        tCtx.fillRect(0, 0, W, H);
        const cw = W / cols;
        const ch = H / rows;
        tCtx.font = `700 ${Math.ceil(ch * 1.02)}px monospace`;
        tCtx.textBaseline = 'top';
        const lines: string[] = [];
        for (let r = 0; r < rows; r++) {
          let line = '';
          for (let c = 0; c < cols; c++) {
            const iTop = (r * 2 * pxW + c) * 4;
            const iBot = ((r * 2 + 1) * pxW + c) * 4;
            const lTop = tuneLum(d[iTop], d[iTop + 1], d[iTop + 2]);
            const lBot = tuneLum(d[iBot], d[iBot + 1], d[iBot + 2]);
            const dither = (r + c) & 1 ? 14 : -14;
            const topOn = lTop > 124 + dither;
            const botOn = lBot > 124 - dither;
            let glyph = ' ';
            if (topOn && botOn) glyph = '█';
            else if (topOn) glyph = '▀';
            else if (botOn) glyph = '▄';
            line += glyph;
            const hexC = toneOf(0.18 + ((lTop + lBot) * 0.5) / 255 * 0.82);
            if (glyph !== ' ') {
              tCtx.fillStyle = hexC;
              tCtx.fillText(glyph, c * cw, r * ch);
            }
          }
          lines.push(line);
        }
        if (collectText) setTextBuffer(lines.join('\n'));
        return;
      }

      if (engId === 'braille') {
        const cols = Math.max(30, Math.min(140, Math.round(density * 0.78)));
        const rows = Math.max(15, Math.floor((H / W) * cols * 0.52));
        const pxW = cols * 2;
        const pxH = rows * 4;
        const d = sampleResized(pxW, pxH);
        tCtx.fillStyle = rgbToHex(loRgb.r, loRgb.g, loRgb.b);
        tCtx.fillRect(0, 0, W, H);
        const cw = W / cols;
        const ch = H / rows;
        tCtx.font = `700 ${Math.ceil(ch * 0.96)}px monospace`;
        tCtx.textBaseline = 'top';
        tCtx.fillStyle = inkColor;
        const lines: string[] = [];
        for (let r = 0; r < rows; r++) {
          let line = '';
          for (let c = 0; c < cols; c++) {
            let mask = 0;
            for (let dy = 0; dy < 4; dy++) {
              for (let dx = 0; dx < 2; dx++) {
                const bitIdx = dx === 0 ? (dy < 3 ? dy : 6) : dy < 3 ? dy + 3 : 7;
                const idx = ((r * 4 + dy) * pxW + (c * 2 + dx)) * 4;
                if (tuneLum(d[idx], d[idx + 1], d[idx + 2]) > 110) mask |= BRAILLE_BITS[bitIdx];
              }
            }
            const glyph = String.fromCharCode(0x2800 + mask);
            line += glyph;
            tCtx.fillText(glyph, c * cw, r * ch);
          }
          lines.push(line);
        }
        if (collectText) setTextBuffer(lines.join('\n'));
        return;
      }

      if (engId === 'edgeglyph') {
        const cols = Math.max(40, Math.min(170, density));
        const rows = Math.max(20, Math.floor((H / W) * cols * 0.56));
        const d = sampleResized(cols, rows);
        const gray = new Float32Array(cols * rows);
        for (let i = 0, p = 0; i < d.length; i += 4, p++) gray[p] = tuneLum(d[i], d[i + 1], d[i + 2]);
        tCtx.fillStyle = rgbToHex(loRgb.r, loRgb.g, loRgb.b);
        tCtx.fillRect(0, 0, W, H);
        const cw = W / cols;
        const ch = H / rows;
        tCtx.font = `700 ${Math.ceil(ch * 0.96)}px monospace`;
        tCtx.textBaseline = 'top';
        const lines: string[] = [];
        for (let y = 0; y < rows; y++) {
          let line = '';
          for (let x = 0; x < cols; x++) {
            const p = y * cols + x;
            const lum = gray[p];
            let glyph = ' ';
            if (x > 0 && x < cols - 1 && y > 0 && y < rows - 1) {
              const gx = -gray[p - cols - 1] + gray[p - cols + 1] - 2 * gray[p - 1] + 2 * gray[p + 1] - gray[p + cols - 1] + gray[p + cols + 1];
              const gy = -gray[p - cols - 1] - 2 * gray[p - cols] - gray[p - cols + 1] + gray[p + cols - 1] + 2 * gray[p + cols] + gray[p + cols + 1];
              if (Math.hypot(gx, gy) > 145) {
                const ang = ((Math.atan2(gy, gx) * 180) / Math.PI + 180) % 180;
                if (ang < 22.5 || ang >= 157.5) glyph = '│';
                else if (ang < 67.5) glyph = '╱';
                else if (ang < 112.5) glyph = '─';
                else glyph = '╲';
              } else if (lum > 205) glyph = '▓';
              else if (lum > 155) glyph = '▒';
              else if (lum > 105) glyph = '░';
              else if (lum > 65) glyph = '·';
            }
            line += glyph;
            if (glyph !== ' ') {
              tCtx.fillStyle = `rgba(${hiRgb.r},${hiRgb.g},${hiRgb.b},${(0.25 + (lum / 255) * 0.75).toFixed(2)})`;
              tCtx.fillText(glyph, x * cw, y * ch);
            }
          }
          lines.push(line);
        }
        if (collectText) setTextBuffer(lines.join('\n'));
        return;
      }

      if (engId === 'ascii' || engId === 'matrixrain') {
        const cols = Math.max(36, Math.min(180, density));
        const cellW = W / cols;
        const cellH = cellW * 1.72;
        const rows = Math.max(12, Math.floor(H / cellH));
        const data = sampleResized(cols, rows);
        tCtx.fillStyle = rgbToHex(loRgb.r, loRgb.g, loRgb.b);
        tCtx.fillRect(0, 0, W, H);
        const ramp = engId === 'matrixrain' ? 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ0123456789' : CHAR_RAMPS[rampKey] || CHAR_RAMPS.ultra70;
        tCtx.font = `700 ${Math.ceil(cellH * 0.94)}px monospace`;
        tCtx.textBaseline = 'top';
        const lines: string[] = [];
        for (let y = 0; y < rows; y++) {
          let line = '';
          for (let x = 0; x < cols; x++) {
            const i = (y * cols + x) * 4;
            const lum = tuneLum(data[i], data[i + 1], data[i + 2]) / 255;
            const idx = Math.min(ramp.length - 1, Math.floor((1 - lum) * ramp.length));
            const glyph = ramp[idx];
            line += glyph;
            const hexC = toneOf(0.22 + lum * 0.78);
            if (glyph !== ' ') {
              tCtx.fillStyle = hexC;
              tCtx.fillText(glyph, x * cellW, y * cellH);
            }
          }
          lines.push(line);
        }
        if (collectText) setTextBuffer(lines.join('\n'));
        return;
      }

      if (collectText) setTextBuffer('');
      const out = tCtx.createImageData(W, H);
      const d = out.data;

      if (engId === 'blueprint') {
        const gray = new Float32Array(W * H);
        for (let i = 0, p = 0; i < src.length; i += 4, p++) gray[p] = tuneLum(src[i], src[i + 1], src[i + 2]);
        const sens = 0.4 + density / 95;
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const p = y * W + x;
            const gx = -gray[p - W - 1] + gray[p - W + 1] - 2 * gray[p - 1] + 2 * gray[p + 1] - gray[p + W - 1] + gray[p + W + 1];
            const gy = -gray[p - W - 1] - 2 * gray[p - W] - gray[p - W + 1] + gray[p + W - 1] + 2 * gray[p + W] + gray[p + W + 1];
            const mag = Math.min(255, Math.hypot(gx, gy) * sens);
            const idx = p * 4;
            d[idx] = Math.min(255, loRgb.r + (mag / 255) * hiRgb.r);
            d[idx + 1] = Math.min(255, loRgb.g + (mag / 255) * hiRgb.g);
            d[idx + 2] = Math.min(255, loRgb.b + (mag / 255) * hiRgb.b);
            d[idx + 3] = 255;
          }
        }
        tCtx.putImageData(out, 0, 0);
        return;
      }

      if (engId === 'thermal') {
        for (let i = 0; i < src.length; i += 4) {
          const t = tuneLum(src[i], src[i + 1], src[i + 2]) / 255;
          let r = 0, g = 0, b = 0;
          if (t < 0.3) { r = 10; g = 10; b = Math.round(60 + (t / 0.3) * 165); }
          else if (t < 0.65) { const k = (t - 0.3) / 0.35; r = Math.round(k * 240); g = Math.round(k * 90); b = Math.round(220 - k * 180); }
          else { const k = (t - 0.65) / 0.35; r = 255; g = Math.round(90 + k * 165); b = Math.round(20 + k * 220); }
          d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
        }
        tCtx.putImageData(out, 0, 0);
        return;
      }

      if (engId === 'glitch') {
        const shift = Math.round((fxIntensity / 100) * 24) + 2;
        for (let y = 0; y < H; y++) {
          const band = Math.sin(y * 0.08 + phaseRef.current * 2);
          const off = Math.abs(band) > 0.65 ? Math.round(band * shift) : 0;
          for (let x = 0; x < W; x++) {
            const rx = Math.max(0, Math.min(W - 1, x + off + 3));
            const bx = Math.max(0, Math.min(W - 1, x - off - 3));
            const i = (y * W + x) * 4;
            const ir = (y * W + rx) * 4;
            const ib = (y * W + bx) * 4;
            const lr = tuneLum(src[ir], src[ir + 1], src[ir + 2]) / 255;
            const lg = tuneLum(src[i], src[i + 1], src[i + 2]) / 255;
            const lb = tuneLum(src[ib], src[ib + 1], src[ib + 2]) / 255;
            d[i] = Math.min(255, Math.round(lr * hiRgb.r + lg * 35));
            d[i + 1] = Math.min(255, Math.round(lg * hiRgb.g));
            d[i + 2] = Math.min(255, Math.round(lb * hiRgb.b + lg * 45));
            d[i + 3] = 255;
          }
        }
        tCtx.putImageData(out, 0, 0);
        return;
      }

      const step = Math.max(4, Math.round(18 - density / 12));
      for (let i = 0; i < src.length; i += 4) {
        const x = (i / 4) % W;
        const y = Math.floor(i / 4 / W);
        let lum = tuneLum(src[i], src[i + 1], src[i + 2]) / 255;
        if (engId === 'scanlines' && y % Math.max(2, Math.round(8 - density / 30)) === 0) lum *= 0.25;
        if (engId === 'posterize') lum = Math.floor(lum * 5) / 4;
        if (engId === 'solarize' && lum > 0.5) lum = 1 - lum;
        if (engId === 'stipple') {
          const dist = Math.hypot((x % step) - step / 2, (y % step) - step / 2);
          lum = dist < lum * step * 0.55 ? 1 : 0.04;
        }
        const rgb = hexToRgb(toneOf(lum));
        d[i] = rgb.r; d[i + 1] = rgb.g; d[i + 2] = rgb.b; d[i + 3] = 255;
      }
      tCtx.putImageData(out, 0, 0);
    },
    [contrast, bias, cutoutGate, invertTone, density, duotone, fxIntensity, inkColor, rampKey, sampleResized, tuneLum]
  );

  const renderScene = useCallback(() => {
    ensureBuffers();
    const img = sourceImgRef.current;
    const canvas = mainCanvasRef.current;
    const orig = origCanvasRef.current;
    if (!img || !canvas || !orig) return;

    const t0 = performance.now();
    const ratio = Math.min(1, 900 / Math.max(img.width, img.height));
    const W = Math.max(240, Math.round(img.width * ratio));
    const H = Math.max(240, Math.round(img.height * ratio));
    canvas.width = W;
    canvas.height = H;
    setResLabel(`${W} x ${H}`);

    orig.width = W;
    orig.height = H;
    const oCtx = orig.getContext('2d', { willReadFrequently: true });
    const mCtx = canvas.getContext('2d');
    if (!oCtx || !mCtx) return;

    oCtx.save();
    oCtx.clearRect(0, 0, W, H);
    if (flipH || flipV) {
      oCtx.translate(flipH ? W : 0, flipV ? H : 0);
      oCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    }
    oCtx.drawImage(img, 0, 0, W, H);
    oCtx.restore();

    const src = oCtx.getImageData(0, 0, W, H).data;
    const hiRgb = hexToRgb(inkColor);
    const loRgb = duotone ? hexToRgb(shadowColor) : { r: 6, g: 26, b: 20 };

    executeEngine(selectedEngine, mCtx, W, H, src, hiRgb, loRgb, true);

    if (overlayEngine !== 'none' && layerCanvasRef.current) {
      const lc = layerCanvasRef.current;
      lc.width = W;
      lc.height = H;
      const lCtx = lc.getContext('2d');
      if (lCtx) {
        executeEngine(overlayEngine, lCtx, W, H, src, hiRgb, loRgb, false);
        mCtx.save();
        mCtx.globalAlpha = overlayOpacity / 100;
        mCtx.globalCompositeOperation = 'screen';
        mCtx.drawImage(lc, 0, 0);
        mCtx.restore();
      }
    }

    if (maskCanvasRef.current && layerCanvasRef.current) {
      const lc = layerCanvasRef.current;
      lc.width = W;
      lc.height = H;
      const lCtx = lc.getContext('2d');
      if (lCtx) {
        lCtx.clearRect(0, 0, W, H);
        lCtx.drawImage(orig, 0, 0, W, H);
        lCtx.globalCompositeOperation = 'destination-in';
        lCtx.drawImage(maskCanvasRef.current, 0, 0, W, H);
        lCtx.globalCompositeOperation = 'source-over';
        mCtx.drawImage(lc, 0, 0);
      }
    }

    if (splitPct > 0) {
      const splitX = Math.round((splitPct / 100) * W);
      mCtx.save();
      mCtx.beginPath();
      mCtx.rect(0, 0, splitX, H);
      mCtx.clip();
      mCtx.drawImage(orig, 0, 0, W, H);
      mCtx.restore();
    }

    if (hudReticle) {
      mCtx.save();
      mCtx.strokeStyle = `rgba(${hiRgb.r},${hiRgb.g},${hiRgb.b},0.65)`;
      mCtx.lineWidth = 1.5;
      const pad = 18;
      const len = 24;
      [
        [pad, pad, 1, 1],
        [W - pad, pad, -1, 1],
        [pad, H - pad, 1, -1],
        [W - pad, H - pad, -1, -1],
      ].forEach(([x, y, dx, dy]) => {
        mCtx.beginPath();
        mCtx.moveTo(x + dx * len, y);
        mCtx.lineTo(x, y);
        mCtx.lineTo(x, y + dy * len);
        mCtx.stroke();
      });
      mCtx.restore();
    }

    if (stampEnabled && stampText.trim()) {
      mCtx.save();
      mCtx.font = '600 11px monospace';
      mCtx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      mCtx.fillText(stampText.trim(), 14, H - 14);
      mCtx.restore();
    }

    setRenderMs((performance.now() - t0).toFixed(1));
  }, [
    duotone,
    ensureBuffers,
    executeEngine,
    flipH,
    flipV,
    hudReticle,
    inkColor,
    overlayEngine,
    overlayOpacity,
    selectedEngine,
    shadowColor,
    splitPct,
    stampEnabled,
    stampText,
  ]);

  // Seed default studio portrait ONLY if no custom uploaded image is loaded
  useEffect(() => {
    if (hasCustomImageRef.current || sourceImgRef.current) return;
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 720;
    const g = c.getContext('2d');
    if (g) {
      const grad = g.createRadialGradient(360, 290, 24, 360, 360, 440);
      grad.addColorStop(0, '#64748b');
      grad.addColorStop(0.55, '#1e293b');
      grad.addColorStop(1, '#030d0a');
      g.fillStyle = grad;
      g.fillRect(0, 0, 720, 720);
      g.fillStyle = '#061a14';
      g.beginPath();
      g.moveTo(140, 720);
      g.quadraticCurveTo(185, 485, 270, 445);
      g.quadraticCurveTo(250, 325, 280, 225);
      g.quadraticCurveTo(360, 135, 440, 225);
      g.quadraticCurveTo(470, 325, 450, 445);
      g.quadraticCurveTo(535, 485, 580, 720);
      g.closePath();
      g.fill();
      g.fillStyle = '#e2e8f0';
      g.beginPath();
      g.ellipse(360, 315, 66, 86, 0, 0, Math.PI * 2);
      g.fill();
    }
    const img = new Image();
    img.onload = () => {
      if (!hasCustomImageRef.current && !sourceImgRef.current) {
        sourceImgRef.current = img;
        renderScene();
      }
    };
    img.src = c.toDataURL('image/png');
  }, [renderScene]);

  useEffect(() => {
    renderScene();
  }, [renderScene]);

  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    const step = () => {
      phaseRef.current += 0.08;
      renderScene();
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [animating, renderScene]);

  const paintMask = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = mainCanvasRef.current;
      const mc = maskCanvasRef.current;
      if (!canvas || !mc) return;
      const mCtx = mc.getContext('2d');
      if (!mCtx) return;
      const rect = canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * mc.width;
      const ny = ((clientY - rect.top) / rect.height) * mc.height;
      mCtx.fillStyle = '#ffffff';
      mCtx.beginPath();
      mCtx.arc(nx, ny, brushSize * 1.4, 0, Math.PI * 2);
      mCtx.fill();
      renderScene();
    },
    [brushSize, renderScene]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (draggingSplitRef.current && canvasShellRef.current) {
        const rect = canvasShellRef.current.getBoundingClientRect();
        const pct = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
        setSplitPct(pct);
      } else if (paintingMaskRef.current && brushMode === 'keep') {
        paintMask(e.clientX, e.clientY);
      } else if (panningRef.current) {
        setPan({ x: e.clientX - panOriginRef.current.x, y: e.clientY - panOriginRef.current.y });
      }
    };
    const onUp = () => {
      draggingSplitRef.current = false;
      paintingMaskRef.current = false;
      panningRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [brushMode, paintMask]);

  // ── Smart Engine Handler (preserves uploaded image) ───────────────────────
  const handleEngineChange = useCallback(
    (nextEngine: EngineId) => {
      setSelectedEngine(nextEngine);
      if (!autoSync) return;
      const nextObj = ENGINES[nextEngine];
      if (!nextObj.supportsText && viewMode === 'textart') {
        setViewMode('canvas');
        showToast('🔗 Switched to Canvas view for visual engine', 'info');
      }
    },
    [autoSync, viewMode, showToast]
  );

  const handleTransmute = useCallback(() => {
    phaseRef.current += 0.35;
    renderScene();
    const chars = textBuffer ? textBuffer.length : 0;
    setHistory(prev => [
      {
        id: uid(),
        engineName: engineObj.name,
        engineId: selectedEngine,
        summary: chars > 0 ? `${chars} Unicode chars · Density ${density}` : `Density ${density} · Contrast ${contrast}`,
        textSnapshot: textBuffer,
        timestamp: new Date(),
        resLabel,
      },
      ...prev.slice(0, 19),
    ]);
    showToast(`🧪 Transmuted with ${engineObj.name}`, 'success');
  }, [renderScene, textBuffer, engineObj.name, selectedEngine, density, contrast, resLabel, showToast]);

  const handleVariation = useCallback(() => {
    const nextDensity = Math.max(48, Math.min(176, density + (Math.random() > 0.5 ? 12 : -12)));
    const nextContrast = Number(Math.max(0.7, Math.min(2.2, contrast + (Math.random() > 0.5 ? 0.15 : -0.15))).toFixed(2));
    setDensity(nextDensity);
    setContrast(nextContrast);
    phaseRef.current += 0.5;
    renderScene();
    showToast('🔄 Generated fresh parameter variation', 'info');
  }, [density, contrast, renderScene, showToast]);

  const randomize = useCallback(() => {
    const keys = Object.keys(ENGINES) as EngineId[];
    const randEngine = keys[Math.floor(Math.random() * keys.length)];
    const randSwatch = SWATCHES[Math.floor(Math.random() * SWATCHES.length)];
    setSelectedEngine(randEngine);
    setInkColor(randSwatch.toUpperCase());
    setDensity(68 + Math.floor(Math.random() * 88));
    setContrast(Number((0.9 + Math.random() * 1.1).toFixed(2)));
    setBias(-25 + Math.floor(Math.random() * 51));
    setSplitPct(0);
    if (!ENGINES[randEngine].supportsText && viewMode === 'textart') {
      setViewMode('canvas');
    }
    showToast(`🎲 Randomized ${ENGINES[randEngine].name}`, 'info');
  }, [viewMode, showToast]);

  const resetAll = useCallback(() => {
    setSelectedEngine('sextant');
    setOverlayEngine('none');
    setInkColor('#c5a059');
    setShadowColor('#061a14');
    setDuotone(true);
    setDensity(116);
    setContrast(1.25);
    setBias(0);
    setFxIntensity(35);
    setSplitPct(50);
    setCutoutGate(0);
    setRampKey('ultra70');
    setInvertTone(false);
    setFlipH(false);
    setFlipV(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setAnimating(false);
    setBrushMode('pan');
    setViewMode('canvas');
    if (maskCanvasRef.current) {
      maskCanvasRef.current.getContext('2d')?.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    }
    showToast('🔄 Reset complete (uploaded image kept)', 'info');
  }, [showToast]);

  const applyPreset = useCallback(
    (preset: StylePreset) => {
      setSelectedEngine(preset.engine);
      setInkColor(preset.color.toUpperCase());
      setShadowColor(preset.shadowColor.toUpperCase());
      setDuotone(preset.duotone);
      setDensity(preset.density);
      setContrast(preset.contrast);
      setBias(preset.bias);
      setOverlayEngine(preset.overlay);
      setCutoutGate(preset.cutoutGate);
      setRampKey(preset.ramp);
      setSplitPct(0);
      if (!ENGINES[preset.engine].supportsText && viewMode === 'textart') {
        setViewMode('canvas');
      }
      setActiveTab('build');
      showToast(`✨ Loaded "${preset.name}"`, 'success');
    },
    [viewMode, showToast]
  );

  const handleFileUpload = useCallback(
    (file?: File) => {
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          hasCustomImageRef.current = true;
          sourceImgRef.current = img;
          setSourceName(file.name);
          if (maskCanvasRef.current) {
            maskCanvasRef.current.getContext('2d')?.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
          }
          setPan({ x: 0, y: 0 });
          setZoom(1);
          renderScene();
          showToast(`📂 Loaded ${file.name}`, 'success');
        };
        if (typeof ev.target?.result === 'string') img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    },
    [renderScene, showToast]
  );

  const copyTextArt = useCallback(() => {
    if (!textBuffer) {
      showToast('Select a Text engine first', 'warn');
      return;
    }
    navigator.clipboard.writeText(textBuffer);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 1800);
    showToast('📋 Copied Text Art buffer', 'success');
  }, [textBuffer, showToast]);

  const exportTxt = useCallback(() => {
    if (!textBuffer) {
      showToast('Select Sextant, Half-Block, Braille, Edge Ink, ASCII, or Cyber Rain first', 'warn');
      return;
    }
    const blob = new Blob([textBuffer], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pocket-alchemist-${selectedEngine}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📄 Downloaded .TXT art', 'success');
  }, [textBuffer, selectedEngine, showToast]);

  const exportSvg = useCallback(() => {
    const c = mainCanvasRef.current;
    if (!c) return;
    const W = c.width;
    const H = c.height;
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${shadowColor}"/>`;
    if (textBuffer) {
      const lines = textBuffer.split('\n');
      const rowH = H / lines.length;
      svg += `<g font-family="monospace" font-weight="bold" font-size="${rowH.toFixed(2)}" fill="${inkColor}">`;
      lines.forEach((ln, idx) => {
        const esc = ln.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        svg += `<text x="0" y="${((idx + 0.85) * rowH).toFixed(2)}" xml:space="preserve">${esc}</text>`;
      });
      svg += `</g>`;
    } else if (origCanvasRef.current) {
      const oCtx = origCanvasRef.current.getContext('2d');
      if (oCtx) {
        const d = oCtx.getImageData(0, 0, W, H).data;
        const step = Math.max(6, Math.round(18 - density / 12));
        svg += `<g fill="${inkColor}">`;
        for (let y = step / 2; y < H; y += step) {
          for (let x = step / 2; x < W; x += step) {
            const i = (Math.floor(y) * W + Math.floor(x)) * 4;
            const dark = 1 - tuneLum(d[i], d[i + 1], d[i + 2]) / 255;
            const r = (dark * step * 0.5).toFixed(2);
            if (parseFloat(r) > 0.4) svg += `<circle cx="${x}" cy="${y}" r="${r}"/>`;
          }
        }
        svg += `</g>`;
      }
    }
    svg += `</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pocket-alchemist-${selectedEngine}-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📐 Downloaded .SVG vector', 'success');
  }, [textBuffer, shadowColor, inkColor, density, tuneLum, selectedEngine, showToast]);

  const downloadPng = useCallback(() => {
    if (!mainCanvasRef.current) return;
    const a = document.createElement('a');
    a.href = mainCanvasRef.current.toDataURL('image/png');
    a.download = `pocket-alchemist-${selectedEngine}-${Date.now()}.png`;
    a.click();
    showToast('📥 Downloaded .PNG render', 'success');
  }, [selectedEngine, showToast]);

  const saveSlot = useCallback(
    (slot: number) => {
      if (typeof window === 'undefined') return;
      window.localStorage.setItem(
        `toolwool_pocket_alchemist_s${slot}`,
        JSON.stringify({
          selectedEngine,
          overlayEngine,
          overlayOpacity,
          inkColor,
          shadowColor,
          duotone,
          density,
          contrast,
          bias,
          fxIntensity,
          cutoutGate,
          rampKey,
          invertTone,
        })
      );
      showToast(`💾 Saved to Slot S${slot}`, 'success');
    },
    [selectedEngine, overlayEngine, overlayOpacity, inkColor, shadowColor, duotone, density, contrast, bias, fxIntensity, cutoutGate, rampKey, invertTone, showToast]
  );

  const loadSlot = useCallback(
    (slot: number) => {
      if (typeof window === 'undefined') return;
      const raw = window.localStorage.getItem(`toolwool_pocket_alchemist_s${slot}`);
      if (!raw) {
        showToast(`Slot S${slot} is empty`, 'warn');
        return;
      }
      const s = JSON.parse(raw);
      if (s.selectedEngine && s.selectedEngine in ENGINES) setSelectedEngine(s.selectedEngine);
      if (s.overlayEngine) setOverlayEngine(s.overlayEngine);
      if (s.inkColor) setInkColor(s.inkColor);
      if (s.shadowColor) setShadowColor(s.shadowColor);
      if (typeof s.duotone === 'boolean') setDuotone(s.duotone);
      if (typeof s.density === 'number') setDensity(s.density);
      if (typeof s.contrast === 'number') setContrast(s.contrast);
      if (typeof s.bias === 'number') setBias(s.bias);
      if (typeof s.fxIntensity === 'number') setFxIntensity(s.fxIntensity);
      if (typeof s.cutoutGate === 'number') setCutoutGate(s.cutoutGate);
      if (s.rampKey) setRampKey(s.rampKey);
      if (typeof s.invertTone === 'boolean') setInvertTone(s.invertTone);
      showToast(`📂 Loaded Slot S${slot}`, 'info');
    },
    [showToast]
  );

  const restoreHistory = useCallback(
    (entry: HistoryEntry) => {
      setSelectedEngine(entry.engineId);
      if (entry.textSnapshot) setTextBuffer(entry.textSnapshot);
      setActiveTab('build');
      showToast(`📜 Restored ${entry.engineName}`, 'info');
    },
    [showToast]
  );

  const filteredPresets = STYLE_PRESETS.filter(
    p =>
      p.name.toLowerCase().includes(presetSearch.toLowerCase()) ||
      p.desc.toLowerCase().includes(presetSearch.toLowerCase())
  );

  const guideData = guideLang === 'en' ? GUIDE_EN : GUIDE_UR;
  const toastBg = toast?.type === 'warn' ? 'bg-amber-500' : toast?.type === 'info' ? 'bg-blue-500' : 'bg-[#c5a059]';
  const wrapperClass = standalone
    ? 'fixed inset-0 z-0 flex items-center justify-center p-2 sm:p-4'
    : 'fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 lg:p-6';

  return (
    <div className={wrapperClass} style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      {!standalone && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      )}
      {standalone && (
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse at 20% 50%, #0d1f18 0%, #061a14 40%, #030d0a 100%)'
              : 'radial-gradient(ellipse at 20% 50%, #f0f7ee 0%, #e8f5e3 40%, #dff0d8 100%)',
          }}
        />
      )}
      {toast && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[300] ${toastBg} text-white text-xs font-bold px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 transition-all`}
          style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── MAIN PANEL ─────────────────────────────────────────────────────── */}
      <div
        className="relative w-full max-w-7xl rounded-2xl overflow-hidden flex flex-col"
        style={{
          height: standalone ? '100vh' : '94vh',
          maxHeight: standalone ? '100vh' : '94vh',
          background: isDark
            ? 'linear-gradient(135deg, #0a1f16 0%, #061a14 50%, #080f0c 100%)'
            : 'linear-gradient(135deg, #f8faf6 0%, #f0f7ee 50%, #eaf4e6 100%)',
          border: '1px solid rgba(197,160,89,0.3)',
          boxShadow: '0 40px 120px rgba(0,0,0,0.6), inset 0 1px 0 rgba(197,160,89,0.2)',
          color: isDark ? '#e2e8f0' : '#1a2e1a',
        }}
      >
        {/* ── HEADER ───────────────────────────────────────────────────────── */}
        <div
          className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-4 border-b"
          style={{
            borderColor: 'rgba(197,160,89,0.2)',
            background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="p-2 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #c5a059, #8a6a2a)' }}
            >
              <Wand2 className="w-5 h-5 text-black" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight italic" style={{ color: '#c5a059' }}>
                  Pocket Alchemist Pro
                </h2>
                <span
                  className="hidden sm:inline text-[9px] font-black px-2 py-0.5 rounded-full border"
                  style={{ borderColor: 'rgba(197,160,89,0.3)', color: '#c5a059' }}
                >
                  v3.0
                </span>
              </div>
              <p
                className="text-[9px] font-mono tracking-widest uppercase"
                style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}
              >
                Engine: {engineObj.name} · View: {viewMode.toUpperCase()} · Auto-Sync {autoSync ? 'ON' : 'OFF'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <label
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all hover:opacity-80"
              style={{
                background: 'rgba(197,160,89,0.12)',
                borderColor: 'rgba(197,160,89,0.3)',
                color: '#c5a059',
              }}
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Upload</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => handleFileUpload(e.target.files?.[0])}
              />
            </label>

            <button
              onClick={() => setAutoSync(p => !p)}
              title="Auto-sync view mode with engine capabilities"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all hover:opacity-80"
              style={{
                background: autoSync ? 'rgba(34,197,94,0.14)' : 'rgba(255,255,255,0.04)',
                borderColor: autoSync ? 'rgba(34,197,94,0.35)' : 'rgba(197,160,89,0.2)',
                color: autoSync ? '#4ade80' : '#c5a059',
              }}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Auto-Sync</span>
            </button>

            <button
              onClick={() => setViewMode(v => (v === 'canvas' ? 'textart' : 'canvas'))}
              title="Toggle between Canvas Render and Live Text Art Buffer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all hover:opacity-80"
              style={{
                background: 'rgba(197,160,89,0.16)',
                borderColor: 'rgba(197,160,89,0.35)',
                color: '#c5a059',
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{viewMode === 'canvas' ? 'Canvas' : 'Text Art'}</span>
            </button>

            <button
              onClick={() => setSidebarOpen(p => !p)}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              className="hidden lg:flex items-center justify-center p-2 rounded-xl border transition-all hover:opacity-80"
              style={{
                background: 'rgba(197,160,89,0.08)',
                borderColor: 'rgba(197,160,89,0.25)',
                color: '#c5a059',
              }}
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>

            <button
              onClick={randomize}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all hover:opacity-80"
              style={{
                background: 'rgba(197,160,89,0.08)',
                borderColor: 'rgba(197,160,89,0.25)',
                color: '#c5a059',
              }}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Randomize</span>
            </button>

            <button
              onClick={resetAll}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all hover:opacity-80"
              style={{
                background: 'rgba(239,68,68,0.08)',
                borderColor: 'rgba(239,68,68,0.25)',
                color: '#ef4444',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>

            <button
              onClick={() => setShowGuide(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all hover:opacity-80"
              style={{
                background: 'rgba(197,160,89,0.08)',
                borderColor: 'rgba(197,160,89,0.25)',
                color: '#c5a059',
              }}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Guide</span>
            </button>

            {standalone && (
              <button
                onClick={() => setIsDark(p => !p)}
                className="p-2 rounded-xl border transition-all hover:opacity-80"
                style={{
                  background: 'rgba(197,160,89,0.08)',
                  borderColor: 'rgba(197,160,89,0.25)',
                  color: '#c5a059',
                }}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            {onClose && !standalone && (
              <button
                onClick={onClose}
                className="p-2 rounded-full transition-all hover:opacity-80"
                style={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* ── BODY ─────────────────────────────────────────────────────────── */}
        <div className="flex-1 flex overflow-hidden">
          {sidebarOpen && (
            <div
              className="hidden lg:flex flex-col w-64 shrink-0 border-r overflow-y-auto"
              style={{
                borderColor: 'rgba(197,160,89,0.12)',
                background: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.3)',
              }}
            >
              <div className="p-4 space-y-1.5">
                <p
                  className="text-[9px] font-black uppercase tracking-widest mb-3 flex items-center gap-1.5"
                  style={{ color: '#c5a059' }}
                >
                  <Layers className="w-3 h-3" /> Select Engine
                </p>
                {(Object.keys(ENGINES) as EngineId[]).map(key => {
                  const eng = ENGINES[key];
                  const active = selectedEngine === key;
                  return (
                    <button
                      key={key}
                      onClick={() => handleEngineChange(key)}
                      className="w-full text-left px-3 py-3 rounded-xl border transition-all group"
                      style={{
                        borderColor: active ? eng.accentColor : 'transparent',
                        background: active
                          ? `${eng.accentColor}12`
                          : isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                      }}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className="text-[11px] font-bold truncate pr-1"
                          style={{ color: active ? eng.accentColor : isDark ? '#cbd5e1' : '#374151' }}
                        >
                          {eng.name}
                        </span>
                        <Badge label={eng.badge} color={eng.accentColor} />
                      </div>
                      <p
                        className="text-[9px] mb-2"
                        style={{ color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.4)' }}
                      >
                        {eng.category} · {eng.supportsText ? '.TXT + .PNG' : '.PNG + .SVG'}
                      </p>
                      {active && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[8px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                            <span>Detail</span><span>{eng.detail}%</span>
                          </div>
                          <StatBar value={eng.detail} color={eng.accentColor} />
                          <div className="flex justify-between text-[8px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                            <span>Speed</span><span>{eng.speed}%</span>
                          </div>
                          <StatBar value={eng.speed} color={eng.accentColor} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mx-4 border-t" style={{ borderColor: 'rgba(197,160,89,0.1)' }} />

              <div className="p-4 space-y-3">
                <div
                  className="p-3 rounded-xl border space-y-2"
                  style={{
                    borderColor: 'rgba(197,160,89,0.15)',
                    background: 'rgba(197,160,89,0.04)',
                  }}
                >
                  <p
                    className="text-[9px] leading-relaxed"
                    style={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}
                  >
                    {engineObj.tip}
                  </p>
                </div>

                <button
                  onClick={() => setShowSettings(p => !p)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all"
                  style={{
                    borderColor: 'rgba(197,160,89,0.15)',
                    background: showSettings ? 'rgba(197,160,89,0.1)' : 'transparent',
                    color: '#c5a059',
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <Settings2 className="w-3 h-3" />
                    <span className="text-[9px] uppercase tracking-wider font-black">Preset Slots</span>
                  </div>
                  <ChevronDown
                    className="w-3 h-3 transition-transform"
                    style={{ transform: showSettings ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  />
                </button>

                {showSettings && (
                  <div
                    className="p-3 rounded-xl border space-y-2.5"
                    style={{
                      borderColor: 'rgba(197,160,89,0.15)',
                      background: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.4)',
                    }}
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map(slot => (
                        <button
                          key={`load-${slot}`}
                          onClick={() => loadSlot(slot)}
                          className="py-1.5 rounded-lg border text-[9px] font-mono font-bold transition-all hover:opacity-80"
                          style={{ borderColor: 'rgba(197,160,89,0.2)', color: '#c5a059' }}
                        >
                          Load S{slot}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map(slot => (
                        <button
                          key={`save-${slot}`}
                          onClick={() => saveSlot(slot)}
                          className="py-1.5 rounded-lg border text-[9px] font-mono font-bold transition-all hover:opacity-80"
                          style={{ borderColor: 'rgba(34,197,94,0.3)', color: '#4ade80' }}
                        >
                          Save S{slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── RIGHT: Builder / Presets / History ────────────────────────── */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div
              className="shrink-0 flex items-center gap-0 border-b px-4"
              style={{
                borderColor: 'rgba(197,160,89,0.12)',
                background: isDark ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.25)',
              }}
            >
              {([
                { id: 'build', label: 'Studio Controls', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
                { id: 'presets', label: 'Style Presets', icon: <Sparkles className="w-3.5 h-3.5" /> },
                { id: 'history', label: `History (${history.length})`, icon: <History className="w-3.5 h-3.5" /> },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="flex items-center gap-1.5 px-4 py-3.5 text-xs font-bold border-b-2 transition-all"
                  style={{
                    borderColor: activeTab === tab.id ? '#c5a059' : 'transparent',
                    color: activeTab === tab.id
                      ? '#c5a059'
                      : isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)',
                  }}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {activeTab === 'presets' && (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={e => setPresetSearch(e.target.value)}
                    placeholder="Search style presets..."
                    className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all"
                    style={{
                      background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.6)',
                      borderColor: 'rgba(197,160,89,0.2)',
                      color: 'inherit',
                    }}
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                    {filteredPresets.map((preset, i) => (
                      <button
                        key={i}
                        onClick={() => applyPreset(preset)}
                        className="p-4 rounded-2xl border text-left transition-all group"
                        style={{
                          borderColor: 'rgba(197,160,89,0.12)',
                          background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.5)',
                        }}
                      >
                        <div className="text-2xl mb-2">{preset.icon}</div>
                        <p
                          className="text-[11px] font-bold leading-tight mb-1 transition-colors group-hover:text-[#c5a059]"
                          style={{ color: isDark ? '#e2e8f0' : '#1a2e1a' }}
                        >
                          {preset.name}
                        </p>
                        <p
                          className="text-[9px] leading-relaxed"
                          style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.4)' }}
                        >
                          {preset.desc}
                        </p>
                        <div className="mt-2 flex items-center gap-1 text-[9px] font-bold" style={{ color: '#c5a059' }}>
                          <ArrowUpRight className="w-3 h-3" />
                          Apply
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'history' && (
                <div className="space-y-3">
                  {history.length === 0 ? (
                    <div className="text-center py-16" style={{ color: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.3)' }}>
                      <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p className="text-sm font-medium">No transmutation history yet</p>
                    </div>
                  ) : (
                    history.map(entry => (
                      <div
                        key={entry.id}
                        className="p-4 rounded-xl border space-y-2"
                        style={{
                          borderColor: 'rgba(197,160,89,0.12)',
                          background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.5)',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold" style={{ color: '#c5a059' }}>
                              {entry.engineName}
                            </span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-mono bg-[#c5a059]/15 text-[#c5a059]">
                              {entry.resLabel}
                            </span>
                          </div>
                          <button
                            onClick={() => restoreHistory(entry)}
                            className="flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-lg transition-all"
                            style={{ color: '#c5a059', background: 'rgba(197,160,89,0.1)' }}
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            Restore
                          </button>
                        </div>
                        <p
                          className="text-[10px] font-mono leading-relaxed"
                          style={{ color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.5)' }}
                        >
                          {entry.summary}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'build' && (
                <>
                  <div className="lg:hidden space-y-1.5">
                    <SelectField
                      label="Engine"
                      icon={<Layers className="w-3 h-3" />}
                      value={selectedEngine}
                      onChange={v => handleEngineChange(v as EngineId)}
                      options={(Object.keys(ENGINES) as EngineId[]).map(k => ({
                        value: k,
                        label: `${ENGINES[k].name} (${ENGINES[k].category})`,
                      }))}
                    />
                  </div>

                  {/* Viewport Section */}
                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                    <span
                      className="text-[9px] font-black uppercase tracking-widest px-2"
                      style={{ color: 'rgba(197,160,89,0.5)' }}
                    >
                      Live Canvas · {sourceName}
                    </span>
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                  </div>

                  <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(197,160,89,0.2)' }}>
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b"
                      style={{
                        borderColor: 'rgba(197,160,89,0.15)',
                        background: isDark ? 'rgba(197,160,89,0.06)' : 'rgba(197,160,89,0.08)',
                      }}
                    >
                      <div className="flex items-center gap-2 text-[9px] font-mono" style={{ color: '#c5a059' }}>
                        <span>{resLabel}</span>
                        <span>·</span>
                        <span>{renderMs} ms</span>
                        <span>·</span>
                        <span>Zoom {Math.round(zoom * 100)}%</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setAnimating(p => !p)}
                          className="flex items-center gap-1 text-[9px] font-bold px-2.5 py-1 rounded-lg border transition-all"
                          style={{
                            color: animating ? '#000' : '#c5a059',
                            background: animating ? '#c5a059' : 'transparent',
                            borderColor: 'rgba(197,160,89,0.3)',
                          }}
                        >
                          {animating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{animating ? 'Pause' : 'Motion'}</span>
                        </button>
                        <button
                          onClick={() => setBrushMode(b => (b === 'pan' ? 'keep' : 'pan'))}
                          className="flex items-center gap-1 text-[9px] font-bold px-2.5 py-1 rounded-lg border transition-all"
                          style={{
                            color: brushMode === 'keep' ? '#000' : '#c5a059',
                            background: brushMode === 'keep' ? '#c5a059' : 'transparent',
                            borderColor: 'rgba(197,160,89,0.3)',
                          }}
                        >
                          {brushMode === 'keep' ? <Eraser className="w-3 h-3" /> : <Hand className="w-3 h-3" />}
                          <span>{brushMode === 'keep' ? 'Keep Orig' : 'Pan'}</span>
                        </button>
                        <button
                          onClick={() => {
                            setZoom(1);
                            setPan({ x: 0, y: 0 });
                          }}
                          className="text-[9px] font-bold px-2 py-1 rounded-lg border transition-all"
                          style={{ color: '#c5a059', borderColor: 'rgba(197,160,89,0.3)' }}
                        >
                          Fit
                        </button>
                      </div>
                    </div>

                    <div
                      onPointerDown={e => {
                        if (brushMode === 'keep') {
                          paintingMaskRef.current = true;
                          paintMask(e.clientX, e.clientY);
                        } else {
                          panningRef.current = true;
                          panOriginRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
                        }
                      }}
                      onWheel={e => {
                        e.preventDefault();
                        setZoom(z => Math.max(0.4, Math.min(3.5, Number((z + (e.deltaY < 0 ? 0.15 : -0.15)).toFixed(2)))));
                      }}
                      className={`relative flex items-center justify-center min-h-[300px] max-h-[380px] overflow-hidden bg-black/60 p-3 ${
                        brushMode === 'keep' ? 'cursor-crosshair' : 'cursor-grab'
                      }`}
                    >
                      {viewMode === 'canvas' ? (
                        <div
                          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                          className="transition-transform duration-75"
                        >
                          <div ref={canvasShellRef} className="relative inline-block overflow-hidden rounded-lg border border-[#c5a059]/30 shadow-2xl">
                            <canvas ref={mainCanvasRef} className="block max-h-[320px] max-w-full" />
                            {splitPct > 0 && (
                              <div
                                onPointerDown={e => {
                                  e.stopPropagation();
                                  draggingSplitRef.current = true;
                                }}
                                style={{ left: `${splitPct}%` }}
                                className="absolute top-0 bottom-0 z-20 flex w-6 -translate-x-1/2 cursor-ew-resize items-center justify-center"
                              >
                                <div className="h-full w-0.5 bg-[#c5a059] shadow-[0_0_8px_#c5a059]" />
                                <div className="absolute flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#c5a059] bg-black font-mono text-[10px] text-[#c5a059]">
                                  ⇄
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <pre className="w-full h-[320px] overflow-auto rounded-lg bg-black p-3 font-mono text-[6px] leading-[1.02] select-all" style={{ color: inkColor }}>
                          {textBuffer || 'Select a Text engine (Sextant, Half-Block, Braille, Edge Ink, ASCII, Cyber Rain) to inspect Unicode text art.'}
                        </pre>
                      )}
                    </div>
                  </div>

                  {/* Optics & Color Section */}
                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                    <span
                      className="text-[9px] font-black uppercase tracking-widest px-2"
                      style={{ color: 'rgba(197,160,89,0.5)' }}
                    >
                      Optics, Palette &amp; Blend
                    </span>
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <SelectField
                      label="Char Ramp"
                      icon={<Sliders className="w-3 h-3" />}
                      value={rampKey}
                      onChange={setRampKey}
                      options={[
                        { value: 'ultra70', label: '70-Level Photorealistic' },
                        { value: 'standard', label: 'Standard (@%#*+=-:. )' },
                        { value: 'blocks', label: 'Block Shades (█▓▒░ )' },
                        { value: 'geometric', label: 'Geometric (◆◈◉●○· )' },
                        { value: 'binary', label: 'Binary (1010/. )' },
                      ]}
                    />

                    <SelectField
                      label="Overlay Blend"
                      icon={<Palette className="w-3 h-3" />}
                      value={overlayEngine}
                      onChange={v => setOverlayEngine(v as OverlayMode)}
                      options={[
                        { value: 'none', label: 'None' },
                        { value: 'blueprint', label: 'Wireframe Edge' },
                        { value: 'scanlines', label: 'CRT Scanlines' },
                        { value: 'glitch', label: 'Glitch Scan' },
                      ]}
                    />

                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest opacity-75" style={{ color: '#c5a059' }}>
                        <Camera className="w-3 h-3" />
                        Ink Swatch
                      </label>
                      <div className="flex items-center gap-2 rounded-lg border px-2.5 py-2" style={{ background: 'rgba(0,0,0,0.25)', borderColor: 'rgba(197,160,89,0.2)' }}>
                        <input
                          type="color"
                          value={inkColor}
                          onChange={e => setInkColor(e.target.value.toUpperCase())}
                          className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent"
                        />
                        <span className="text-[11px] font-mono">{inkColor}</span>
                      </div>
                    </div>
                  </div>

                  {/* Swatch Strip */}
                  <div className="grid grid-cols-8 sm:grid-cols-16 gap-1.5">
                    {SWATCHES.map(hex => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setInkColor(hex.toUpperCase())}
                        style={{ backgroundColor: hex }}
                        className={`h-5 w-full rounded border transition-transform ${
                          inkColor.toLowerCase() === hex.toLowerCase() ? 'border-white scale-105' : 'border-white/15 opacity-80 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] font-mono uppercase" style={{ color: '#c5a059' }}>
                        <span>Density</span>
                        <span>{density}</span>
                      </div>
                      <input
                        type="range"
                        min={40}
                        max={180}
                        value={density}
                        onChange={e => setDensity(Number(e.target.value))}
                        className="w-full h-1"
                        style={{ accentColor: '#c5a059' }}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] font-mono uppercase" style={{ color: '#c5a059' }}>
                        <span>Contrast</span>
                        <span>{contrast.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={2.4}
                        step={0.05}
                        value={contrast}
                        onChange={e => setContrast(Number(e.target.value))}
                        className="w-full h-1"
                        style={{ accentColor: '#c5a059' }}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] font-mono uppercase" style={{ color: '#c5a059' }}>
                        <span>Split Compare</span>
                        <span>{splitPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={splitPct}
                        onChange={e => setSplitPct(Number(e.target.value))}
                        className="w-full h-1"
                        style={{ accentColor: '#c5a059' }}
                      />
                    </div>
                  </div>

                  {/* Extra Toggles & Stamp */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-widest block" style={{ color: 'rgba(197,160,89,0.7)' }}>
                        Watermark / Stamp (optional)
                      </label>
                      <input
                        type="text"
                        value={stampText}
                        onChange={e => setStampText(e.target.value)}
                        placeholder="e.g., TOOLWOOL // POCKET ALCHEMIST PRO"
                        className="w-full px-3 py-2.5 rounded-lg border text-[11px] outline-none transition-all"
                        style={{
                          background: isDark ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.6)',
                          borderColor: 'rgba(197,160,89,0.2)',
                          color: 'inherit',
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap items-end gap-2">
                      <button
                        type="button"
                        onClick={() => setDuotone(d => !d)}
                        className="px-3 py-2.5 rounded-lg border text-[10px] font-bold uppercase"
                        style={{
                          borderColor: 'rgba(197,160,89,0.25)',
                          background: duotone ? 'rgba(197,160,89,0.16)' : 'transparent',
                          color: '#c5a059',
                        }}
                      >
                        Duotone: {duotone ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvertTone(v => !v)}
                        className="px-3 py-2.5 rounded-lg border text-[10px] font-bold uppercase"
                        style={{
                          borderColor: 'rgba(197,160,89,0.25)',
                          background: invertTone ? 'rgba(197,160,89,0.16)' : 'transparent',
                          color: '#c5a059',
                        }}
                      >
                        Invert: {invertTone ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFlipH(f => !f)}
                        className="px-3 py-2.5 rounded-lg border text-[10px] font-bold uppercase"
                        style={{
                          borderColor: 'rgba(197,160,89,0.25)',
                          background: flipH ? 'rgba(197,160,89,0.16)' : 'transparent',
                          color: '#c5a059',
                        }}
                      >
                        Flip H
                      </button>
                      <button
                        type="button"
                        onClick={() => setFlipV(f => !f)}
                        className="px-3 py-2.5 rounded-lg border text-[10px] font-bold uppercase"
                        style={{
                          borderColor: 'rgba(197,160,89,0.25)',
                          background: flipV ? 'rgba(197,160,89,0.16)' : 'transparent',
                          color: '#c5a059',
                        }}
                      >
                        Flip V
                      </button>
                    </div>
                  </div>

                  {/* Primary Action CTA */}
                  <div className="flex gap-2.5">
                    <button
                      onClick={handleTransmute}
                      className="flex-1 py-4 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-[0.18em] transition-all active:scale-[0.98] flex items-center justify-center gap-2.5"
                      style={{
                        background: 'linear-gradient(135deg, #c5a059 0%, #8a6a2a 100%)',
                        boxShadow: '0 8px 32px rgba(197,160,89,0.3)',
                        color: '#000',
                      }}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Transmute &amp; Log</span>
                    </button>

                    <button
                      onClick={handleVariation}
                      title="Generate a fresh parameter variation"
                      className="px-4 py-4 rounded-2xl border font-bold text-xs uppercase tracking-wider transition-all active:scale-[0.98] flex items-center gap-2"
                      style={{
                        background: 'rgba(197,160,89,0.1)',
                        borderColor: 'rgba(197,160,89,0.35)',
                        color: '#c5a059',
                      }}
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span className="hidden sm:inline">Variation</span>
                    </button>
                  </div>

                  {/* Export & Text Buffer Box */}
                  <div className="space-y-3">
                    <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(197,160,89,0.2)' }}>
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b"
                        style={{
                          borderColor: 'rgba(197,160,89,0.15)',
                          background: isDark ? 'rgba(197,160,89,0.06)' : 'rgba(197,160,89,0.08)',
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#c5a059' }}>
                            ✅ Export Formats ({engineObj.name})
                          </span>
                          <span className="text-[8px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                            {textBuffer ? `${textBuffer.length} chars` : 'Raster/Vector'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={exportTxt}
                            className="flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-lg border transition-all"
                            style={{ color: '#c5a059', borderColor: 'rgba(197,160,89,0.3)' }}
                          >
                            <FileText className="w-2.5 h-2.5" />
                            <span>.TXT</span>
                          </button>
                          <button
                            onClick={exportSvg}
                            className="flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-lg border transition-all"
                            style={{ color: '#c5a059', borderColor: 'rgba(197,160,89,0.3)' }}
                          >
                            <Layers className="w-2.5 h-2.5" />
                            <span>.SVG</span>
                          </button>
                          <button
                            onClick={downloadPng}
                            className="flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-lg border transition-all"
                            style={{ color: '#c5a059', borderColor: 'rgba(197,160,89,0.3)' }}
                          >
                            <Download className="w-2.5 h-2.5" />
                            <span>.PNG</span>
                          </button>
                          <button
                            onClick={copyTextArt}
                            className="flex items-center gap-1 text-[9px] font-bold px-2.5 py-1 rounded-lg border transition-all"
                            style={
                              copiedText
                                ? { background: '#22c55e', color: '#fff', borderColor: '#22c55e' }
                                : { color: '#c5a059', borderColor: 'rgba(197,160,89,0.3)' }
                            }
                          >
                            {copiedText ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy TXT</>}
                          </button>
                        </div>
                      </div>

                      <div
                        className="p-3.5 text-[10px] font-mono leading-relaxed max-h-28 overflow-auto select-all"
                        style={{ color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.6)' }}
                      >
                        {textBuffer || `Visual canvas active (${resLabel}). Switch to a Text engine like Sextant Sub-Pixel or Half-Block HD to generate Unicode text art.`}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[9px] font-mono" style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}>
                      {[
                        `Engine: ${engineObj.name}`,
                        `Density: ${density}`,
                        `Contrast: ${contrast.toFixed(2)}`,
                        `Overlay: ${overlayEngine}`,
                        `Resolution: ${resLabel}`,
                      ].map((item, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 rounded-lg border"
                          style={{ borderColor: 'rgba(197,160,89,0.12)', background: 'rgba(197,160,89,0.04)' }}
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── GUIDE OVERLAY ────────────────────────────────────────────────── */}
        {showGuide && (
          <div
            className="absolute inset-0 z-[120] flex flex-col"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, #0a1f16 0%, #061a14 100%)'
                : 'linear-gradient(135deg, #f8faf6 0%, #f0f7ee 100%)',
            }}
          >
            <div
              className="shrink-0 flex items-center justify-between px-6 py-4 border-b"
              style={{
                borderColor: 'rgba(197,160,89,0.2)',
                background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)',
              }}
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5" style={{ color: '#c5a059' }} />
                <h3 className="text-lg font-black uppercase tracking-tight" style={{ color: '#c5a059' }}>
                  Pocket Alchemist Pro Guide
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex p-1 rounded-xl border" style={{ borderColor: 'rgba(197,160,89,0.2)' }}>
                  {(['en', 'ur'] as const).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setGuideLang(lang)}
                      className="px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
                      style={{
                        background: guideLang === lang ? '#c5a059' : 'transparent',
                        color: guideLang === lang ? '#000' : isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)',
                      }}
                    >
                      {lang === 'en' ? 'English' : 'اردو'}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowGuide(false)}
                  className="p-2 rounded-full transition-all"
                  style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}
                >
                  <X className="w-5 h-5" style={{ color: isDark ? '#fff' : '#000' }} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto" dir={guideLang === 'ur' ? 'rtl' : 'ltr'}>
              <div className="max-w-3xl mx-auto px-6 py-8 space-y-8">
                {guideData.map((section, si) => (
                  <section key={si} className="space-y-4">
                    <h4 className="text-base font-black flex items-center gap-2" style={{ color: '#c5a059' }}>
                      <span className="text-xl">{section.icon}</span>
                      {section.title}
                    </h4>
                    {section.content && (
                      <p className="text-sm leading-relaxed" style={{ color: isDark ? '#94a3b8' : '#4b5563' }}>
                        {section.content}
                      </p>
                    )}
                    {section.weights && (
                      <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'rgba(197,160,89,0.2)' }}>
                        <div className="divide-y" style={{ borderColor: 'rgba(197,160,89,0.1)' }}>
                          {section.weights.map((w, i) => (
                            <div key={i} className="flex items-center gap-4 px-4 py-3">
                              <code className="text-xs font-mono font-bold shrink-0" style={{ color: '#c5a059' }}>
                                {w.tag}
                              </code>
                              <span className="text-xs" style={{ color: isDark ? '#94a3b8' : '#4b5563' }}>
                                {w.desc}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
