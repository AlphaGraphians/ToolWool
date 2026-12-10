import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles, X, BookOpen, Copy, Check,
  ChevronDown, LayoutGrid, Shuffle, Wand2, Download,
  Zap, Info, RotateCcw, ArrowUpRight, History,
  Settings2, Eye, EyeOff, PanelLeftClose, PanelLeftOpen,
  Layers, Target, Camera, Palette, Sun, Moon, Link2, RefreshCw
} from 'lucide-react';

// ─── TYPES ────────────────────────────────────────────────────────────────────
type ModelKey = keyof typeof MODELS;
type PromptStyle = 'cinematic' | 'editorial' | 'tags';

interface HistoryEntry {
  id: string;
  model: string;
  positive: string;
  negative: string;
  tokens: number;
  timestamp: Date;
  style: PromptStyle;
}

// ─── MODEL DEFINITIONS ────────────────────────────────────────────────────────
const MODELS = {
  absolute_qnn: {
    name: 'AbsoluteReality QNN',
    badge: 'NPU',
    accentColor: '#a855f7',
    clipSkip: 2,
    cfgRange: [5, 8] as [number, number],
    steps: [20, 30] as [number, number],
    sampler: 'DPM++ 2M Karras',
    cues: [
      'captured as a realistic cinematic still with natural skin texture and subtle 35mm film grain',
      'rendered with lifelike surface detail, authentic shadows, and natural film grain',
      'filmed on 35mm stock with organic grain and realistic tonal depth',
    ],
    negative: 'lowres, blurry, bad anatomy, deformed hands, extra fingers, missing fingers, extra limbs, disfigured, plastic skin, watermark, signature, text',
    tip: 'Great for realistic scenes and characters on mobile NPU. Keep CFG around 6–7.',
    strength: 95,
    speed: 90,
  },
  hyperspire: {
    name: 'HyperSpire V5 QNN',
    badge: 'NPU',
    accentColor: '#7c3aed',
    clipSkip: 2,
    cfgRange: [6, 9] as [number, number],
    steps: [25, 35] as [number, number],
    sampler: 'Euler a',
    cues: [
      'framed like a dramatic feature-film still with crisp focus and rich shadow depth',
      'composed with strong cinematic contrast, clean separation, and natural depth of field',
      'shot with high-contrast cinematic framing and atmospheric shadow falloff',
    ],
    negative: 'lowres, monochrome, grayscale, bad anatomy, extra fingers, missing fingers, blurry, duplicate, watermark, text, signature',
    tip: 'Strong for dramatic lighting, armor/action scenes, and wide or low-angle shots.',
    strength: 90,
    speed: 85,
  },
  realisian: {
    name: 'RealisianV6 QNN',
    badge: 'NPU',
    accentColor: '#6366f1',
    clipSkip: 2,
    cfgRange: [5, 7] as [number, number],
    steps: [20, 28] as [number, number],
    sampler: 'DPM++ SDE',
    cues: [
      'captured as an unpolished portrait photograph with natural skin pores and directional light',
      'rendered with candid portrait realism, fine skin texture, and soft natural falloff',
      'shot as a natural portrait with authentic expression and subtle depth',
    ],
    negative: 'lowres, monochrome, grayscale, bad anatomy, extra fingers, missing fingers, blurry, bad feet, airbrushed skin, watermark, signature',
    tip: 'Ideal for expressive close-ups and character portraits with natural skin detail.',
    strength: 92,
    speed: 88,
  },
  anything_v5: {
    name: 'Anything V5.0',
    badge: 'Anime',
    accentColor: '#ec4899',
    clipSkip: 2,
    cfgRange: [7, 11] as [number, number],
    steps: [20, 30] as [number, number],
    sampler: 'DPM++ 2M Karras',
    cues: [
      'illustrated in a detailed anime feature style with expressive eyes and layered background depth',
      'drawn with crisp anime linework, rich background atmosphere, and expressive character staging',
      'styled as an animated film frame with clean line art and depth',
    ],
    negative: 'lowres, bad anatomy, bad hands, missing fingers, extra digits, cropped, jpeg artifacts, blurry, bad proportions, watermark, signature, text',
    tip: 'Best for anime scenes and storytelling frames with Clip Skip 2.',
    strength: 88,
    speed: 92,
  },
  absolute_cpu: {
    name: 'Absolute Reality CPU',
    badge: 'CPU',
    accentColor: '#22c55e',
    clipSkip: 2,
    cfgRange: [5, 8] as [number, number],
    steps: [20, 30] as [number, number],
    sampler: 'DPM++ 2M Karras',
    cues: [
      'captured as a natural photograph with balanced exposure and crisp material detail',
      'rendered with realistic textures and balanced highlights and shadows',
      'photographed with clean natural exposure and authentic detail',
    ],
    negative: 'lowres, bad anatomy, bad hands, missing fingers, extra digits, blurry, deformed, watermark, signature, text',
    tip: 'CPU inference mode — keep steps around 20–24 for quicker turns.',
    strength: 95,
    speed: 40,
  },
  yukimix: {
    name: 'CuteYukiMix',
    badge: 'Anime',
    accentColor: '#f472b6',
    clipSkip: 2,
    cfgRange: [7, 10] as [number, number],
    steps: [20, 28] as [number, number],
    sampler: 'Euler a',
    cues: [
      'styled with soft cel-shaded anime coloring, expressive eyes, and gentle atmospheric light',
      'illustrated with delicate shading, soft colors, and clear character focus',
      'crafted as a soft anime scene with harmonious color balance',
    ],
    negative: 'lowres, bad anatomy, bad hands, missing fingers, deformed, blurry, monochrome, watermark, signature, text',
    tip: 'Best for soft stylized anime scenes and gentle moods.',
    strength: 82,
    speed: 93,
  },
  chillout: {
    name: 'ChilloutMix',
    badge: 'Asian',
    accentColor: '#eab308',
    clipSkip: 2,
    cfgRange: [6, 9] as [number, number],
    steps: [25, 35] as [number, number],
    sampler: 'DPM++ 2M Karras',
    cues: [
      'photographed as a natural East Asian portrait with soft light and shallow depth',
      'captured with natural skin tones, soft daylight, and clean background separation',
      'shot as a lifelike portrait with soft natural illumination',
    ],
    negative: 'lowres, monochrome, grayscale, bad anatomy, bad hands, missing fingers, blurry, bad feet, watermark, signature, text',
    tip: 'Best for natural East Asian portraits in soft or daylight conditions.',
    strength: 91,
    speed: 75,
  },
};

// ─── SMART DEPENDENCY RULES ───────────────────────────────────────────────────
const NON_HUMAN_SUBJECTS = new Set([
  'Animal / Pet',
  'Landscape',
  'Architecture',
  'Food',
  'Abstract',
]);

const SUBJECT_RECOMMENDATIONS: Record<string, {
  model?: ModelKey;
  env: string;
  lighting: string;
  camera: string;
  mood: string;
  hair?: string;
}> = {
  'Woman Portrait': {
    model: 'realisian',
    env: 'Natural Outdoor',
    lighting: 'Golden Hour',
    camera: 'Portrait (85mm)',
    mood: 'Warm & Cozy',
    hair: 'Long Black',
  },
  'Man Portrait': {
    model: 'absolute_qnn',
    env: 'Urban Street',
    lighting: 'Dramatic Side',
    camera: 'Portrait (85mm)',
    mood: 'Dark & Gritty',
    hair: 'Short Brown',
  },
  'Anime Girl': {
    model: 'anything_v5',
    env: 'Japanese Street',
    lighting: 'Soft Natural',
    camera: 'Portrait (85mm)',
    mood: 'Dreamy / Soft',
    hair: 'Pink Anime',
  },
  'Anime Boy': {
    model: 'anything_v5',
    env: 'Urban Street',
    lighting: 'Blue Hour',
    camera: 'Street (35mm)',
    mood: 'Cold & Lonely',
    hair: 'Blue Anime',
  },
  'Group Shot': {
    model: 'absolute_qnn',
    env: 'Cafe / Indoor',
    lighting: 'Soft Natural',
    camera: 'Street (35mm)',
    mood: 'Warm & Cozy',
  },
  'Animal / Pet': {
    model: 'absolute_qnn',
    env: 'Natural Outdoor',
    lighting: 'Golden Hour',
    camera: 'Telephoto (200mm)',
    mood: 'Warm & Cozy',
  },
  'Landscape': {
    model: 'hyperspire',
    env: 'Mountains / Snow',
    lighting: 'Golden Hour',
    camera: 'Wide Cinematic',
    mood: 'Epic / Heroic',
  },
  'Architecture': {
    model: 'hyperspire',
    env: 'Urban Street',
    lighting: 'Blue Hour',
    camera: 'Low Angle',
    mood: 'Epic / Heroic',
  },
  'Food': {
    model: 'absolute_qnn',
    env: 'Cafe / Indoor',
    lighting: 'Studio Softbox',
    camera: 'Macro Detail',
    mood: 'Warm & Cozy',
  },
  'Abstract': {
    model: 'hyperspire',
    env: 'Dark / Moody',
    lighting: 'Neon / Cyberpunk',
    camera: 'Macro Detail',
    mood: 'Ethereal / Magical',
  },
};

const CLOTHING_TENSION_SYNC: Record<string, { lighting: string; mood: string; env?: string }> = {
  'Fantasy Armor': { lighting: 'Dramatic Side', mood: 'Dark & Gritty', env: 'Dark / Moody' },
  'Military Tactical': { lighting: 'Dramatic Side', mood: 'Dark & Gritty', env: 'Urban Street' },
};

const LIGHTING_MOOD_SYNC: Record<string, string> = {
  'Golden Hour': 'Warm & Cozy',
  'Blue Hour': 'Cold & Lonely',
  'Dramatic Side': 'Dark & Gritty',
  'Neon / Cyberpunk': 'Dark & Gritty',
  'Candlelight': 'Warm & Cozy',
  'Soft Natural': 'Dreamy / Soft',
  'Overcast / Soft': 'Cold & Lonely',
  'Backlight / Rim': 'Ethereal / Magical',
};

// ─── RICH VARIANT OPTIONS ─────────────────────────────────────────────────────
const SUBJECT_OPTIONS: Record<string, string[]> = {
  'Woman Portrait': [
    'a woman with expressive eyes and natural features',
    'a woman captured in a candid portrait with expressive eyes',
    'a woman framed cleanly with natural facial character',
  ],
  'Man Portrait': [
    'a man with a defined jawline and natural features',
    'a man captured in a grounded portrait with steady presence',
    'a man framed with strong facial structure and natural texture',
  ],
  'Anime Girl': [
    'an anime girl with expressive eyes and clean character design',
    'an anime girl staged in an expressive narrative frame',
    'an anime girl with vivid eyes and detailed hair movement',
  ],
  'Anime Boy': [
    'an anime boy with sharp eyes and clean character staging',
    'an anime boy framed in an atmospheric narrative shot',
    'an anime boy with focused expression and crisp linework',
  ],
  'Group Shot': [
    'a small group of people sharing a natural moment together',
    'several companions interacting candidly in a shared scene',
    'a small group gathered naturally with unposed expressions',
  ],
  'Animal / Pet': [
    'a wild animal moving through its natural habitat with detailed fur',
    'a creature in its natural environment with textured coat and alert posture',
    'an animal captured in the wild with rich fur detail',
  ],
  'Landscape': [
    'a sweeping natural landscape with layered ridges and atmospheric depth',
    'an expansive terrain stretching toward distant peaks under open sky',
    'a layered natural vista with depth from foreground to horizon',
  ],
  'Architecture': [
    'an architectural structure with clean geometric lines and rich masonry',
    'a striking building facade with crisp structural geometry and shadow play',
    'an architectural space defined by strong lines and material texture',
  ],
  'Food': [
    'an artisanal dish plated with fresh ingredients and rich texture',
    'a close culinary presentation showing crisp textures and fresh detail',
    'a freshly plated dish with natural surface sheen and detail',
  ],
  'Abstract': [
    'an abstract composition of sculptural forms, light refraction, and depth',
    'an abstract visual study of layered textures and shifting light',
    'a sculptural abstract arrangement with rich contrast and form',
  ],
};

const AGE_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Young Adult (20s)': ['in her/his mid-20s', 'around twenty-five years old'],
  'Middle Aged': ['in her/his late 30s', 'around late thirties'],
  'Mature': ['in her/his early 50s', 'mature with seasoned presence'],
  'Elderly': ['elderly with deeply characterful lines', 'aged with quiet wisdom and weathered lines'],
  'Teen (AI Safe)': ['a youthful teenager', 'young and energetic'],
};

const ETHNICITY_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'East Asian': ['of East Asian heritage', 'with East Asian features'],
  'South Asian': ['of South Asian heritage', 'with South Asian features'],
  'Caucasian': ['of European heritage', 'with European features'],
  'African': ['of African heritage with deep rich skin tone', 'with rich dark skin and African features'],
  'Latin': ['of Latin heritage with warm skin tone', 'with warm Latin complexion'],
  'Middle Eastern': ['of Middle Eastern heritage with warm complexion', 'with Middle Eastern features and warm skin'],
  'Mixed': ['of mixed heritage', 'with blended heritage features'],
};

const HAIR_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Long Black': ['long dark hair falling naturally past the shoulders', 'flowing black hair with natural movement'],
  'Short Brown': ['short textured brown hair', 'cropped brown hair with natural volume'],
  'Blonde Wavy': ['wavy blonde hair catching soft highlights', 'loose wavy blonde hair'],
  'Red Curly': ['curly auburn-red hair with natural bounce', 'textured red curls'],
  'White/Silver': ['silver-white hair with clean strands', 'sleek silver-white hair'],
  'Pink Anime': ['styled pastel-pink anime hair', 'layered pink anime hair'],
  'Blue Anime': ['layered cobalt-blue anime hair', 'swept blue anime hair'],
  'Bun / Updo': ['hair gathered neatly into an updo', 'hair pulled back into a clean bun'],
  'Hijab': ['wearing a neatly draped fabric hijab', 'wearing a soft flowing hijab'],
};

const EXPRESSION_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Neutral / Calm': ['holding a calm, composed expression', 'with a quiet, steady expression'],
  'Smiling': ['with a warm, genuine smile', 'showing a soft, natural smile'],
  'Laughing': ['caught mid-laugh with an open, lively expression', 'laughing naturally with bright energy'],
  'Serious': ['with a focused, serious gaze', 'wearing a determined, serious expression'],
  'Shy / Blushing': ['with a quiet, reserved expression', 'looking slightly away with a gentle expression'],
  'Confident': ['with a confident, direct gaze', 'projecting quiet confidence and poise'],
  'Sad / Emotional': ['with a reflective, melancholic expression', 'carrying a quiet, emotional look'],
  'Surprised': ['with a sudden, surprised expression', 'with wide eyes and an expression of surprise'],
};

const CLOTHING_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Casual Wear': ['wearing a relaxed cotton shirt and tailored trousers', 'dressed in casual everyday cotton layers'],
  'Formal Business': ['wearing a sharp tailored blazer and crisp shirt', 'dressed in structured formal business attire'],
  'Traditional (Eastern)': ['wearing embroidered traditional shalwar kameez', 'dressed in classic South Asian shalwar kameez'],
  'Kimono': ['wearing a woven traditional kimono with natural folds', 'dressed in a patterned kimono'],
  'School Uniform': ['wearing a neat blazer and pleated uniform', 'dressed in a crisp school uniform'],
  'Fantasy Armor': ['wearing scarred steel and weathered leather armor', 'clad in battle-worn medieval-fantasy armor'],
  'Military Tactical': ['wearing matte tactical field gear and utility straps', 'equipped in realistic tactical field attire'],
  'Streetwear': ['wearing a layered utility jacket and urban streetwear', 'dressed in modern streetwear with a light jacket'],
  'Traditional Hijab': ['wearing a flowing modest abaya and matching hijab', 'dressed in a modest abaya with draped hijab'],
};

const ENVIRONMENT_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Studio / Clean BG': ['against a clean, uncluttered dark-neutral studio backdrop', 'in a quiet studio space with a seamless dark background'],
  'Natural Outdoor': ['amid tall trees, foliage, and natural outdoor depth', 'in an open natural setting with greenery and uneven terrain'],
  'Urban Street': ['along a textured city street with buildings and depth', 'on an urban sidewalk lined with weathered buildings'],
  'Cafe / Indoor': ['inside a warm, quiet cafe with wood accents and soft background blur', 'in a cozy interior cafe with subtle background depth'],
  'Fantasy World': ['inside a misty ancient forest with moss-draped trunks', 'amid ancient woodland shrouded in low mist'],
  'Cyberpunk City': ['on a rain-slicked night street beneath glowing signs', 'in a wet night district illuminated by neon signage'],
  'Japanese Street': ['in a narrow evening lane lit by glowing lanterns', 'along a quiet evening street lined with warm lanterns'],
  'Beach / Ocean': ['along a wind-swept shoreline where gentle waves meet sand', 'by the ocean surf under a wide coastal sky'],
  'Mountains / Snow': ['among jagged snow-covered peaks in crisp mountain air', 'high in a rugged alpine pass with snow and stone'],
  'Dark / Moody': ['inside a dimly lit stone chamber with drifting mist and deep shadow', 'within a moody, low-lit space with heavy shadow pockets'],
};

const LIGHTING_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Soft Natural': ['soft diffused daylight shaping gentle shadows', 'even, natural daylight with soft shadow falloff'],
  'Studio Softbox': ['controlled softbox key light with clean highlights', 'balanced studio softbox illumination'],
  'Golden Hour': ['low-angle golden hour sunlight casting long, warm shadows', 'warm late-afternoon sun raking across the scene'],
  'Blue Hour': ['cool twilight blue-hour light settling over the frame', 'deep blue twilight illumination with soft ambient contrast'],
  'Dramatic Side': ['hard directional side light carving deep shadows', 'strong side lighting creating high-contrast shadow planes'],
  'Neon / Cyberpunk': ['vivid neon light reflecting off wet surfaces and edges', 'colored night lights casting crisp highlights and deep shadows'],
  'Candlelight': ['warm flickering candlelight casting intimate, soft shadows', 'low warm flame light illuminating nearby surfaces'],
  'Overcast / Soft': ['diffused overcast sky light with soft, even contrast', 'flat, gentle overcast daylight with minimal harshness'],
  'Backlight / Rim': ['crisp rim light tracing edges against a darker background', 'strong backlight creating a clean edge glow'],
};

const CAMERA_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Portrait (85mm)': ['85mm lens at f/1.8, medium close-up with shallow depth of field', '85mm portrait framing with soft background separation'],
  'Wide Cinematic': ['24mm wide lens, sweeping cinematic frame with deep focus', '24mm wide-angle shot capturing broad spatial context'],
  'Macro Detail': ['100mm macro perspective, tight close-up on fine surface texture', 'close macro framing highlighting minute textures'],
  'Telephoto (200mm)': ['200mm telephoto lens compressing foreground and background', '200mm telephoto framing with tight background compression'],
  'Street (35mm)': ['35mm documentary lens at eye level with natural perspective', '35mm candid framing with natural spatial depth'],
  'Fish-Eye': ['wide curved perspective capturing the full surrounding space', 'expansive wide-angle view with natural curvature'],
  'Low Angle': ['low camera angle looking upward for heightened presence', 'low-angle shot emphasizing height and scale'],
  'Birds Eye': ['overhead top-down view showing clear layout and geometry', 'high overhead angle looking straight down'],
  'Close-Up Face': ['tight close-up focused on the eyes and facial detail', 'intimate close-up framing the face with sharp eye focus'],
};

const MOOD_OPTIONS: Record<string, string[]> = {
  'Not Specified': [],
  'Dreamy / Soft': ['a calm, airy mood with soft tonal transitions', 'a gentle, unhurried mood with soft highlights'],
  'Dark & Gritty': ['a gritty, grounded mood with heavy shadows and raw realism', 'a tense, raw mood with deep shadow contrast'],
  'Warm & Cozy': ['a warm, inviting mood with rich golden tones', 'a close, comfortable mood with warm color balance'],
  'Cold & Lonely': ['a quiet, solitary mood with cool muted tones', 'an isolated, contemplative mood in cool tones'],
  'Epic / Heroic': ['a grand, sweeping sense of scale and drama', 'a bold, monumental atmosphere with high drama'],
  'Ethereal / Magical': ['a quiet, otherworldly mood with subtle atmospheric glow', 'a hushed, atmospheric mood with soft light diffusion'],
  'Vintage / Retro': ['a classic analog film mood with muted color tones', 'a nostalgic film-graded mood with warm-cool balance'],
  'Horror / Eerie': ['an eerie, suspenseful mood in low-key shadow', 'an unsettling, quiet nocturnal mood'],
};

// ─── STYLE PRESETS ────────────────────────────────────────────────────────────
interface StylePreset {
  name: string;
  icon: string;
  desc: string;
  model: ModelKey;
  subject: string;
  ethnicity?: string;
  hair?: string;
  expression?: string;
  clothing?: string;
  env: string;
  lighting: string;
  camera: string;
  mood: string;
  extra?: string;
}

const STYLE_PRESETS: StylePreset[] = [
  {
    name: 'Cinematic Portrait',
    icon: '🎬',
    desc: 'Dramatic side-lit portrait with 85mm depth',
    model: 'realisian',
    subject: 'Woman Portrait',
    hair: 'Long Black',
    expression: 'Neutral / Calm',
    clothing: 'Formal Business',
    lighting: 'Dramatic Side',
    camera: 'Portrait (85mm)',
    env: 'Studio / Clean BG',
    mood: 'Dark & Gritty',
    extra: 'subtle lens flare across the dark backdrop',
  },
  {
    name: 'K-Drama Daylight',
    icon: '🌸',
    desc: 'Soft window-lit indoor aesthetic',
    model: 'chillout',
    subject: 'Woman Portrait',
    ethnicity: 'East Asian',
    hair: 'Long Black',
    expression: 'Shy / Blushing',
    clothing: 'Casual Wear',
    lighting: 'Soft Natural',
    camera: 'Portrait (85mm)',
    env: 'Cafe / Indoor',
    mood: 'Dreamy / Soft',
    extra: 'morning light filtering through cafe glass',
  },
  {
    name: 'Anime Key Visual',
    icon: '🌺',
    desc: 'Clean anime scene with painted depth',
    model: 'anything_v5',
    subject: 'Anime Girl',
    hair: 'Pink Anime',
    expression: 'Smiling',
    clothing: 'School Uniform',
    lighting: 'Soft Natural',
    camera: 'Street (35mm)',
    env: 'Japanese Street',
    mood: 'Dreamy / Soft',
    extra: 'petals drifting past parked bicycles',
  },
  {
    name: 'Dark Fantasy Warrior',
    icon: '⚔️',
    desc: 'Battle-worn armor in dramatic rim light',
    model: 'hyperspire',
    subject: 'Woman Portrait',
    hair: 'White/Silver',
    expression: 'Serious',
    clothing: 'Fantasy Armor',
    lighting: 'Dramatic Side',
    camera: 'Low Angle',
    env: 'Dark / Moody',
    mood: 'Dark & Gritty',
    extra: 'gripping a notched steel blade with ash in the air',
  },
  {
    name: 'Golden Hour Street',
    icon: '🌆',
    desc: 'Candid 35mm urban portrait in warm sun',
    model: 'absolute_qnn',
    subject: 'Man Portrait',
    hair: 'Short Brown',
    expression: 'Confident',
    clothing: 'Streetwear',
    lighting: 'Golden Hour',
    env: 'Urban Street',
    camera: 'Street (35mm)',
    mood: 'Warm & Cozy',
    extra: 'walking along a brick wall as late sun hits',
  },
  {
    name: 'Traditional Pakistani',
    icon: '🌙',
    desc: 'Modest South Asian portrait in soft light',
    model: 'absolute_qnn',
    subject: 'Woman Portrait',
    ethnicity: 'South Asian',
    hair: 'Hijab',
    expression: 'Smiling',
    clothing: 'Traditional Hijab',
    lighting: 'Soft Natural',
    camera: 'Portrait (85mm)',
    env: 'Natural Outdoor',
    mood: 'Warm & Cozy',
    extra: 'standing beside a sunlit courtyard garden',
  },
  {
    name: 'Night City Rain',
    icon: '⚡',
    desc: 'Wet evening street with neon reflections',
    model: 'hyperspire',
    subject: 'Woman Portrait',
    hair: 'Short Brown',
    expression: 'Serious',
    clothing: 'Streetwear',
    lighting: 'Neon / Cyberpunk',
    camera: 'Street (35mm)',
    env: 'Dark & Gritty',
    mood: 'Dark & Gritty',
    extra: 'rain glistening on shoulders and wet asphalt',
  },
  {
    name: 'Alpine Landscape',
    icon: '🏔️',
    desc: 'Wide mountain vista at golden sunrise',
    model: 'hyperspire',
    subject: 'Landscape',
    lighting: 'Golden Hour',
    env: 'Mountains / Snow',
    camera: 'Wide Cinematic',
    mood: 'Epic / Heroic',
    extra: 'low cloud bands below snow-dusted ridges',
  },
  {
    name: 'Wildlife Telephoto',
    icon: '🐺',
    desc: 'Crisp wildlife portrait in natural habitat',
    model: 'absolute_qnn',
    subject: 'Animal / Pet',
    lighting: 'Golden Hour',
    env: 'Natural Outdoor',
    camera: 'Telephoto (200mm)',
    mood: 'Warm & Cozy',
    extra: 'pausing on rocky ground with sharp eye focus',
  },
  {
    name: 'Vintage 35mm Film',
    icon: '📷',
    desc: 'Warm analog film portrait outdoors',
    model: 'realisian',
    subject: 'Woman Portrait',
    hair: 'Blonde Wavy',
    expression: 'Smiling',
    clothing: 'Casual Wear',
    lighting: 'Golden Hour',
    env: 'Natural Outdoor',
    camera: 'Street (35mm)',
    mood: 'Vintage / Retro',
    extra: 'soft analog highlight bloom and fine grain',
  },
  {
    name: 'Culinary Macro',
    icon: '🍜',
    desc: 'Close-up food photography with soft light',
    model: 'absolute_qnn',
    subject: 'Food',
    lighting: 'Studio Softbox',
    camera: 'Macro Detail',
    env: 'Cafe / Indoor',
    mood: 'Warm & Cozy',
    extra: 'faint steam rising above a stoneware bowl',
  },
  {
    name: 'Modern Architecture',
    icon: '🏛️',
    desc: 'Low-angle twilight architectural shot',
    model: 'hyperspire',
    subject: 'Architecture',
    lighting: 'Blue Hour',
    camera: 'Low Angle',
    env: 'Urban Street',
    mood: 'Epic / Heroic',
    extra: 'warm lit windows against a deep twilight sky',
  },
];

// ─── GUIDE DATA ───────────────────────────────────────────────────────────────
const GUIDE_EN = [
  {
    icon: '🎬',
    title: 'Dynamic Scene Construction',
    content: 'Instead of locking your choices into one rigid sentence template, each generation varies phrasing and sentence order while keeping Subject, Environment, Lighting, Camera, and Mood aligned.',
  },
  {
    icon: '🔗',
    title: 'Smart Dependency Rules',
    content: null,
    weights: [
      { tag: 'Non-Human Subjects', desc: 'Selecting Animal, Landscape, Architecture, Food, or Abstract disables human-only fields automatically' },
      { tag: 'Armor / Tactical Gear', desc: 'Shifts lighting and mood toward gritty/dramatic contrast unless overridden manually' },
      { tag: 'Variation Button', desc: 'Generates a fresh phrasing of your current scene without changing your dropdown selections' },
    ],
  },
];

const GUIDE_UR = [
  {
    icon: '🎬',
    title: 'ڈائنامک سین کمپوزیشن',
    content: 'ہر بار ایک ہی بندھا ٹکا جملہ بنانے کے بجائے، یہ ٹول منتخب شدہ Subject، ماحول، لائٹنگ، کیمرہ اور موڈ کو ہم آہنگ رکھتے ہوئے جملوں کی ترتیب اور انداز بدلتا ہے۔',
  },
  {
    icon: '🔗',
    title: 'اسمارٹ ڈیپینڈنسی رولز',
    content: null,
    weights: [
      { tag: 'Non-Human Subjects', desc: 'Animal، Landscape، Architecture، Food یا Abstract چننے پر انسانی فیلڈز خود بند ہو جاتی ہیں' },
      { tag: 'Armor / Tactical Gear', desc: 'لائٹنگ اور موڈ کو gritty/dramatic رخ دیتی ہے (جسے آپ بعد میں خود بدل سکتے ہیں)' },
      { tag: 'Variation Button', desc: 'آپشنز تبدیل کیے بغیر موجودہ سین کا نیا، زیادہ قدرتی ڈرافٹ بناتا ہے' },
    ],
  },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function pickVariant(list: string[], seedIndex: number): string {
  if (!list || list.length === 0) return '';
  return list[Math.abs(seedIndex) % list.length];
}

function capitalizeFirst(str: string): string {
  const trimmed = str.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function ensurePeriod(str: string): string {
  const trimmed = str.trim().replace(/,+$/, '');
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function countUnits(text: string, style: PromptStyle): number {
  if (!text.trim()) return 0;
  return style === 'tags'
    ? text.split(',').filter(t => t.trim().length > 0).length
    : text.trim().split(/\s+/).length;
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
  options: Record<string, unknown>;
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
          {Object.keys(options).map(opt => (
            <option key={opt} value={opt} style={{ background: '#1a1a2e', color: '#e2e8f0' }}>
              {opt}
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
interface PromptGeneratorProps {
  onClose?: () => void;
  standalone?: boolean;
}

export default function PromptGenerator({ onClose, standalone = false }: PromptGeneratorProps) {
  const [isDark, setIsDark] = useState(true);
  useEffect(() => {
    if (standalone) {
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [isDark, standalone]);

  // ── Core state ─────────────────────────────────────────────────────────────
  const [selectedModel, setSelectedModel] = useState<ModelKey>('realisian');
  const [promptStyle, setPromptStyle] = useState<PromptStyle>('cinematic');
  const [autoSync, setAutoSync] = useState(true);
  const [variationTick, setVariationTick] = useState(0);

  const [subject, setSubject] = useState('Woman Portrait');
  const [age, setAge] = useState('Young Adult (20s)');
  const [ethnicity, setEthnicity] = useState('Not Specified');
  const [hair, setHair] = useState('Long Black');
  const [expression, setExpression] = useState('Neutral / Calm');
  const [clothing, setClothing] = useState('Casual Wear');
  const [environment, setEnvironment] = useState('Natural Outdoor');
  const [lighting, setLighting] = useState('Golden Hour');
  const [camera, setCamera] = useState('Portrait (85mm)');
  const [mood, setMood] = useState('Warm & Cozy');
  const [extraAction, setExtraAction] = useState('');
  const [customNegative, setCustomNegative] = useState('');

  // ── Output state ───────────────────────────────────────────────────────────
  const [positiveOutput, setPositiveOutput] = useState('');
  const [negativeOutput, setNegativeOutput] = useState('');
  const [copiedPos, setCopiedPos] = useState(false);
  const [copiedNeg, setCopiedNeg] = useState(false);
  const [unitCount, setUnitCount] = useState(0);
  const [showNeg, setShowNeg] = useState(true);

  // ── UI state ───────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'info' | 'warn' } | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [guideLang, setGuideLang] = useState<'en' | 'ur'>('en');
  const [activeTab, setActiveTab] = useState<'build' | 'presets' | 'history'>('build');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [cfg, setCfg] = useState(6);
  const [steps, setSteps] = useState(24);
  const [showSettings, setShowSettings] = useState(false);
  const [presetSearch, setPresetSearch] = useState('');

  const model = MODELS[selectedModel];
  const isHumanSubject = !NON_HUMAN_SUBJECTS.has(subject);

  const showToast = useCallback((msg: string, type: 'success' | 'info' | 'warn' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    setCfg(Math.round((model.cfgRange[0] + model.cfgRange[1]) / 2));
    setSteps(Math.round((model.steps[0] + model.steps[1]) / 2));
  }, [selectedModel, model.cfgRange, model.steps]);

  // ── Smart Dependent Handlers ───────────────────────────────────────────────
  const handleModelChange = useCallback((nextModel: ModelKey) => {
    setSelectedModel(nextModel);
    if (!autoSync) return;

    if ((nextModel === 'anything_v5' || nextModel === 'yukimix') && !subject.startsWith('Anime')) {
      setSubject('Anime Girl');
      setHair('Pink Anime');
      setClothing('School Uniform');
      setEnvironment('Japanese Street');
      setLighting('Soft Natural');
      setMood('Dreamy / Soft');
      showToast('🔗 Synced scene for Anime model', 'info');
    } else if (nextModel === 'chillout' && isHumanSubject) {
      setEthnicity('East Asian');
      setLighting('Soft Natural');
      setCamera('Portrait (85mm)');
      showToast('🔗 Synced East Asian portrait setup', 'info');
    } else if ((nextModel === 'realisian' || nextModel === 'absolute_qnn') && subject.startsWith('Anime')) {
      setSubject('Woman Portrait');
      setHair('Long Black');
      setClothing('Casual Wear');
      setLighting('Golden Hour');
      setMood('Warm & Cozy');
      showToast('🔗 Synced realistic portrait setup', 'info');
    }
  }, [autoSync, subject, isHumanSubject, showToast]);

  const handleSubjectChange = useCallback((nextSubject: string) => {
    setSubject(nextSubject);
    if (!autoSync) return;

    const nonHuman = NON_HUMAN_SUBJECTS.has(nextSubject);
    if (nonHuman) {
      setAge('Not Specified');
      setEthnicity('Not Specified');
      setHair('Not Specified');
      setExpression('Not Specified');
      setClothing('Not Specified');
    } else {
      if (age === 'Not Specified') setAge('Young Adult (20s)');
      if (expression === 'Not Specified') setExpression('Neutral / Calm');
      if (clothing === 'Not Specified') setClothing('Casual Wear');
    }

    const rec = SUBJECT_RECOMMENDATIONS[nextSubject];
    if (rec) {
      if (rec.model) setSelectedModel(rec.model);
      setEnvironment(rec.env);
      setLighting(rec.lighting);
      setCamera(rec.camera);
      setMood(rec.mood);
      if (!nonHuman && rec.hair) setHair(rec.hair);
      if (nextSubject === 'Anime Girl' || nextSubject === 'Anime Boy') {
        setEthnicity('Not Specified');
      }
      showToast(`🔗 Synced settings for ${nextSubject}`, 'info');
    }
  }, [autoSync, age, expression, clothing, showToast]);

  const handleClothingChange = useCallback((nextClothing: string) => {
    setClothing(nextClothing);
    if (!autoSync) return;
    const sync = CLOTHING_TENSION_SYNC[nextClothing];
    if (sync) {
      setLighting(sync.lighting);
      setMood(sync.mood);
      if (sync.env) setEnvironment(sync.env);
      showToast(`🔗 Adjusted lighting & mood for ${nextClothing}`, 'info');
    }
  }, [autoSync, showToast]);

  const handleLightingChange = useCallback((nextLighting: string) => {
    setLighting(nextLighting);
    if (!autoSync) return;
    const matchedMood = LIGHTING_MOOD_SYNC[nextLighting];
    if (matchedMood) {
      setMood(matchedMood);
    }
  }, [autoSync]);

  // ── Dynamic Prompt Generator ───────────────────────────────────────────────
  const buildPromptWithSeed = useCallback((seed: number) => {
    const m = MODELS[selectedModel];
    const subjPhrase = pickVariant(SUBJECT_OPTIONS[subject] || [], seed);
    const agePhrase = isHumanSubject ? pickVariant(AGE_OPTIONS[age] || [], seed + 1) : '';
    const ethPhrase = isHumanSubject ? pickVariant(ETHNICITY_OPTIONS[ethnicity] || [], seed + 2) : '';
    const hairPhrase = isHumanSubject ? pickVariant(HAIR_OPTIONS[hair] || [], seed + 3) : '';
    const exprPhrase = isHumanSubject ? pickVariant(EXPRESSION_OPTIONS[expression] || [], seed + 4) : '';
    const clothPhrase = isHumanSubject ? pickVariant(CLOTHING_OPTIONS[clothing] || [], seed + 5) : '';
    const envPhrase = pickVariant(ENVIRONMENT_OPTIONS[environment] || [], seed + 6);
    const lightPhrase = pickVariant(LIGHTING_OPTIONS[lighting] || [], seed + 7);
    const camPhrase = pickVariant(CAMERA_OPTIONS[camera] || [], seed + 8);
    const moodPhrase = pickVariant(MOOD_OPTIONS[mood] || [], seed + 9);
    const styleCue = pickVariant(m.cues, seed + 10);

    const actionRaw = extraAction.trim();
    const actionSentence = actionRaw
      ? ensurePeriod(
          /^(holding|carrying|walking|standing|sitting|looking|gazing|wearing|facing|leaning|moving)/i.test(actionRaw)
            ? `Action detail: ${actionRaw}`
            : capitalizeFirst(actionRaw)
        )
      : '';

    let positive = '';

    if (promptStyle === 'tags') {
      const clauses = [
        subjPhrase,
        agePhrase,
        ethPhrase,
        hairPhrase,
        exprPhrase,
        clothPhrase,
        envPhrase,
        lightPhrase,
        camPhrase,
        moodPhrase,
        actionRaw,
        styleCue,
      ].filter(Boolean);

      const seen = new Set<string>();
      positive = clauses
        .filter(c => {
          const k = c.toLowerCase();
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .join(', ');
    } else if (promptStyle === 'editorial') {
      // Setting-led editorial composition
      const lead = envPhrase
        ? ensurePeriod(`In ${envPhrase.replace(/^(set |against |amid |along |within |on |in )/i, '')}`)
        : '';
      const subjectLine = ensurePeriod(
        capitalizeFirst(
          [subjPhrase, agePhrase, ethPhrase, hairPhrase, clothPhrase, exprPhrase].filter(Boolean).join(', ')
        )
      );
      const lightMoodLine = ensurePeriod(
        capitalizeFirst([lightPhrase, moodPhrase ? `with ${moodPhrase}` : ''].filter(Boolean).join(', '))
      );
      const camLine = ensurePeriod(capitalizeFirst(camPhrase));
      const cueLine = ensurePeriod(capitalizeFirst(styleCue));

      positive = [lead, subjectLine, actionSentence, lightMoodLine, camLine, cueLine]
        .filter(Boolean)
        .join(' ');
    } else {
      // Subject-led cinematic prose with varied sentence structure
      const subjectBlock = ensurePeriod(
        capitalizeFirst(
          [subjPhrase, agePhrase, ethPhrase, hairPhrase, exprPhrase, clothPhrase]
            .filter(Boolean)
            .join(', ')
        )
      );
      const envAndLight = ensurePeriod(
        capitalizeFirst(
          [envPhrase, lightPhrase ? `under ${lightPhrase}` : '']
            .filter(Boolean)
            .join(', ')
        )
      );
      const moodAndCamera = ensurePeriod(
        capitalizeFirst(
          [moodPhrase ? `Sets ${moodPhrase}` : '', camPhrase]
            .filter(Boolean)
            .join(', ')
        )
      );
      const cueLine = ensurePeriod(capitalizeFirst(styleCue));

      const orderA = [subjectBlock, actionSentence, envAndLight, moodAndCamera, cueLine];
      const orderB = [envAndLight, subjectBlock, actionSentence, moodAndCamera, cueLine];
      positive = (seed % 2 === 0 ? orderA : orderB).filter(Boolean).join(' ');
    }

    const negative = customNegative.trim()
      ? `${m.negative}, ${customNegative.trim()}`
      : m.negative;

    return { positive, negative };
  }, [
    selectedModel,
    subject,
    isHumanSubject,
    age,
    ethnicity,
    hair,
    expression,
    clothing,
    environment,
    lighting,
    camera,
    mood,
    extraAction,
    promptStyle,
    customNegative,
  ]);

  const commitPrompt = useCallback((nextSeed: number, labelPrefix = 'Generated') => {
    const { positive, negative } = buildPromptWithSeed(nextSeed);
    const count = countUnits(positive, promptStyle);
    setPositiveOutput(positive);
    setNegativeOutput(negative);
    setUnitCount(count);

    setHistory(prev => [
      {
        id: uid(),
        model: MODELS[selectedModel].name,
        positive,
        negative,
        tokens: count,
        timestamp: new Date(),
        style: promptStyle,
      },
      ...prev.slice(0, 19),
    ]);

    showToast(`✨ ${labelPrefix} (${count} ${promptStyle === 'tags' ? 'tags' : 'words'})`, 'success');
  }, [buildPromptWithSeed, promptStyle, selectedModel, showToast]);

  const handleGenerate = useCallback(() => {
    const next = variationTick + 1;
    setVariationTick(next);
    commitPrompt(next, 'Prompt ready');
  }, [variationTick, commitPrompt]);

  const handleVariation = useCallback(() => {
    const next = variationTick + 3;
    setVariationTick(next);
    commitPrompt(next, 'New phrasing generated');
  }, [variationTick, commitPrompt]);

  // ── Randomize & Reset & Presets ──────────────────────────────────────────
  const randomize = useCallback(() => {
    const pickKey = (keys: string[]) => keys[Math.floor(Math.random() * keys.length)];
    const nextSubject = pickKey(Object.keys(SUBJECT_OPTIONS));
    const nonHuman = NON_HUMAN_SUBJECTS.has(nextSubject);
    const rec = SUBJECT_RECOMMENDATIONS[nextSubject];

    setSubject(nextSubject);
    if (rec?.model) setSelectedModel(rec.model);

    if (nonHuman) {
      setAge('Not Specified');
      setEthnicity('Not Specified');
      setHair('Not Specified');
      setExpression('Not Specified');
      setClothing('Not Specified');
    } else {
      const isAnime = nextSubject.startsWith('Anime');
      setAge(pickKey(Object.keys(AGE_OPTIONS).filter(k => k !== 'Not Specified')));
      setEthnicity(isAnime ? 'Not Specified' : pickKey(Object.keys(ETHNICITY_OPTIONS).filter(k => k !== 'Not Specified')));
      setHair(
        isAnime
          ? pickKey(['Pink Anime', 'Blue Anime', 'Long Black', 'White/Silver'])
          : pickKey(['Long Black', 'Short Brown', 'Blonde Wavy', 'Red Curly', 'Bun / Updo', 'Hijab'])
      );
      setExpression(pickKey(Object.keys(EXPRESSION_OPTIONS).filter(k => k !== 'Not Specified')));
      const nextCloth = isAnime
        ? pickKey(['School Uniform', 'Casual Wear', 'Fantasy Armor', 'Kimono'])
        : pickKey(['Casual Wear', 'Formal Business', 'Traditional (Eastern)', 'Streetwear', 'Traditional Hijab']);
      setClothing(nextCloth);

      const tension = CLOTHING_TENSION_SYNC[nextCloth];
      if (tension) {
        setEnvironment(tension.env || rec?.env || 'Dark / Moody');
        setLighting(tension.lighting);
        setMood(tension.mood);
        setCamera(rec?.camera || 'Portrait (85mm)');
        setExtraAction('');
        const nextTick = variationTick + 1;
        setVariationTick(nextTick);
        showToast(`🎲 Randomized ${nextSubject} scene`, 'info');
        return;
      }
    }

    const nextLight = rec?.lighting || pickKey(Object.keys(LIGHTING_OPTIONS).filter(k => k !== 'Not Specified'));
    setEnvironment(rec?.env || pickKey(Object.keys(ENVIRONMENT_OPTIONS).filter(k => k !== 'Not Specified')));
    setLighting(nextLight);
    setCamera(rec?.camera || pickKey(Object.keys(CAMERA_OPTIONS).filter(k => k !== 'Not Specified')));
    setMood(LIGHTING_MOOD_SYNC[nextLight] || rec?.mood || 'Warm & Cozy');
    setExtraAction('');
    setVariationTick(t => t + 1);
    showToast(`🎲 Randomized ${nextSubject} scene`, 'info');
  }, [variationTick, showToast]);

  const resetAll = useCallback(() => {
    setSelectedModel('realisian');
    setSubject('Woman Portrait');
    setAge('Young Adult (20s)');
    setEthnicity('Not Specified');
    setHair('Long Black');
    setExpression('Neutral / Calm');
    setClothing('Casual Wear');
    setEnvironment('Natural Outdoor');
    setLighting('Golden Hour');
    setCamera('Portrait (85mm)');
    setMood('Warm & Cozy');
    setExtraAction('');
    setCustomNegative('');
    setPositiveOutput('');
    setNegativeOutput('');
    setUnitCount(0);
    setVariationTick(0);
    showToast('🔄 Reset complete', 'info');
  }, [showToast]);

  const applyPreset = useCallback((preset: StylePreset) => {
    const nonHuman = NON_HUMAN_SUBJECTS.has(preset.subject);
    setSelectedModel(preset.model);
    setSubject(preset.subject);
    setAge(nonHuman ? 'Not Specified' : 'Young Adult (20s)');
    setEthnicity(nonHuman ? 'Not Specified' : (preset.ethnicity || 'Not Specified'));
    setHair(nonHuman ? 'Not Specified' : (preset.hair || 'Not Specified'));
    setExpression(nonHuman ? 'Not Specified' : (preset.expression || 'Not Specified'));
    setClothing(nonHuman ? 'Not Specified' : (preset.clothing || 'Not Specified'));
    setEnvironment(preset.env);
    setLighting(preset.lighting);
    setCamera(preset.camera);
    setMood(preset.mood);
    setExtraAction(preset.extra || '');
    setActiveTab('build');
    showToast(`✨ Loaded "${preset.name}"`, 'success');
  }, [showToast]);

  const copyPositive = useCallback(() => {
    navigator.clipboard.writeText(positiveOutput);
    setCopiedPos(true);
    setTimeout(() => setCopiedPos(false), 1800);
  }, [positiveOutput]);

  const copyNegative = useCallback(() => {
    navigator.clipboard.writeText(negativeOutput);
    setCopiedNeg(true);
    setTimeout(() => setCopiedNeg(false), 1800);
  }, [negativeOutput]);

  const downloadPrompt = useCallback(() => {
    if (!positiveOutput) return;
    const content = [
      `=== PROMPT MATRIX — ${model.name} (${promptStyle}) ===`,
      `Generated: ${new Date().toLocaleString()}`,
      '',
      `[POSITIVE]`,
      positiveOutput,
      '',
      `[NEGATIVE]`,
      negativeOutput,
      '',
      `[SETTINGS]`,
      `CFG: ${cfg} | Steps: ${steps} | Clip Skip: ${model.clipSkip} | Sampler: ${model.sampler}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prompt-matrix-${selectedModel}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📥 Downloaded .txt', 'success');
  }, [positiveOutput, negativeOutput, model, promptStyle, cfg, steps, selectedModel, showToast]);

  const restoreHistory = useCallback((entry: HistoryEntry) => {
    setPositiveOutput(entry.positive);
    setNegativeOutput(entry.negative);
    setUnitCount(entry.tokens);
    setPromptStyle(entry.style);
    setActiveTab('build');
    showToast('📜 Restored from history', 'info');
  }, [showToast]);

  const filteredPresets = STYLE_PRESETS.filter(p =>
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
                  Prompt Matrix
                </h2>
                <span
                  className="hidden sm:inline text-[9px] font-black px-2 py-0.5 rounded-full border"
                  style={{ borderColor: 'rgba(197,160,89,0.3)', color: '#c5a059' }}
                >
                  v2.3
                </span>
              </div>
              <p
                className="text-[9px] font-mono tracking-widest uppercase"
                style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}
              >
                Style: {promptStyle.toUpperCase()} · Auto-Sync {autoSync ? 'ON' : 'OFF'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setAutoSync(p => !p)}
              title="Auto-sync dependent fields"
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
              onClick={() =>
                setPromptStyle(s => (s === 'cinematic' ? 'editorial' : s === 'editorial' ? 'tags' : 'cinematic'))
              }
              title="Cycle prompt phrasing style: Cinematic -> Editorial -> Tags"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all hover:opacity-80"
              style={{
                background: 'rgba(197,160,89,0.16)',
                borderColor: 'rgba(197,160,89,0.35)',
                color: '#c5a059',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {promptStyle === 'cinematic' ? 'Cinematic' : promptStyle === 'editorial' ? 'Editorial' : 'Tags'}
              </span>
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
                  <Layers className="w-3 h-3" /> Select Model
                </p>
                {(Object.keys(MODELS) as ModelKey[]).map(key => {
                  const m = MODELS[key];
                  const active = selectedModel === key;
                  return (
                    <button
                      key={key}
                      onClick={() => handleModelChange(key)}
                      className="w-full text-left px-3 py-3 rounded-xl border transition-all group"
                      style={{
                        borderColor: active ? m.accentColor : 'transparent',
                        background: active
                          ? `${m.accentColor}12`
                          : isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                      }}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className="text-[11px] font-bold truncate pr-1"
                          style={{ color: active ? m.accentColor : isDark ? '#cbd5e1' : '#374151' }}
                        >
                          {m.name}
                        </span>
                        <Badge label={m.badge} color={m.accentColor} />
                      </div>
                      <p
                        className="text-[9px] mb-2"
                        style={{ color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.4)' }}
                      >
                        CFG {m.cfgRange[0]}–{m.cfgRange[1]} · Steps {m.steps[0]}–{m.steps[1]}
                      </p>
                      {active && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[8px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                            <span>Quality</span><span>{m.strength}%</span>
                          </div>
                          <StatBar value={m.strength} color={m.accentColor} />
                          <div className="flex justify-between text-[8px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                            <span>Speed</span><span>{m.speed}%</span>
                          </div>
                          <StatBar value={m.speed} color={m.accentColor} />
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
                  <div className="flex gap-1.5 items-start">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: '#c5a059' }} />
                    <p
                      className="text-[9px] leading-relaxed"
                      style={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}
                    >
                      {model.tip}
                    </p>
                  </div>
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
                    <span className="text-[9px] uppercase tracking-wider font-black">Settings</span>
                  </div>
                  <ChevronDown
                    className="w-3 h-3 transition-transform"
                    style={{ transform: showSettings ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  />
                </button>

                {showSettings && (
                  <div
                    className="p-3 rounded-xl border space-y-3"
                    style={{
                      borderColor: 'rgba(197,160,89,0.15)',
                      background: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.4)',
                    }}
                  >
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <label className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'rgba(197,160,89,0.7)' }}>
                          CFG Scale
                        </label>
                        <span className="text-[9px] font-mono font-bold" style={{ color: '#c5a059' }}>
                          {cfg}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={20}
                        value={cfg}
                        onChange={e => setCfg(Number(e.target.value))}
                        className="w-full h-1"
                        style={{ accentColor: '#c5a059' }}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <label className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'rgba(197,160,89,0.7)' }}>
                          Steps
                        </label>
                        <span className="text-[9px] font-mono font-bold" style={{ color: '#c5a059' }}>
                          {steps}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={60}
                        value={steps}
                        onChange={e => setSteps(Number(e.target.value))}
                        className="w-full h-1"
                        style={{ accentColor: '#c5a059' }}
                      />
                    </div>

                    <div
                      className="text-[9px] font-mono space-y-0.5 pt-1 border-t"
                      style={{
                        color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)',
                        borderColor: 'rgba(197,160,89,0.1)',
                      }}
                    >
                      <p>Clip Skip: {model.clipSkip}</p>
                      <p>Sampler: {model.sampler}</p>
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
                { id: 'build', label: 'Build Prompt', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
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
                    placeholder="Search presets..."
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
                      <p className="text-sm font-medium">No history yet</p>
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
                              {entry.model}
                            </span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-mono bg-[#c5a059]/15 text-[#c5a059]">
                              {entry.tokens} {entry.style === 'tags' ? 'tags' : 'words'}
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
                          className="text-[10px] font-mono leading-relaxed line-clamp-2"
                          style={{ color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.5)' }}
                        >
                          {entry.positive}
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
                      label="Model"
                      icon={<Layers className="w-3 h-3" />}
                      value={selectedModel}
                      onChange={v => handleModelChange(v as ModelKey)}
                      options={MODELS}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                    <span
                      className="text-[9px] font-black uppercase tracking-widest px-2"
                      style={{ color: 'rgba(197,160,89,0.5)' }}
                    >
                      {isHumanSubject ? 'Subject & Character' : 'Subject (Character Fields Auto-Disabled)'}
                    </span>
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <SelectField
                      label="Subject / Type"
                      icon={<Target className="w-3 h-3" />}
                      value={subject}
                      onChange={handleSubjectChange}
                      options={SUBJECT_OPTIONS}
                    />
                    <SelectField
                      label="Age Range"
                      value={age}
                      onChange={setAge}
                      options={AGE_OPTIONS}
                      disabled={!isHumanSubject}
                    />
                    <SelectField
                      label="Ethnicity / Look"
                      value={ethnicity}
                      onChange={setEthnicity}
                      options={ETHNICITY_OPTIONS}
                      disabled={!isHumanSubject}
                    />
                    <SelectField
                      label="Hair Style"
                      value={hair}
                      onChange={setHair}
                      options={HAIR_OPTIONS}
                      disabled={!isHumanSubject}
                    />
                    <SelectField
                      label="Expression"
                      value={expression}
                      onChange={setExpression}
                      options={EXPRESSION_OPTIONS}
                      disabled={!isHumanSubject}
                    />
                    <SelectField
                      label="Clothing"
                      value={clothing}
                      onChange={handleClothingChange}
                      options={CLOTHING_OPTIONS}
                      disabled={!isHumanSubject}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                    <span
                      className="text-[9px] font-black uppercase tracking-widest px-2"
                      style={{ color: 'rgba(197,160,89,0.5)' }}
                    >
                      Scene, Camera & Atmosphere
                    </span>
                    <div className="h-px flex-1" style={{ background: 'rgba(197,160,89,0.12)' }} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <SelectField
                      label="Environment"
                      icon={<Palette className="w-3 h-3" />}
                      value={environment}
                      onChange={setEnvironment}
                      options={ENVIRONMENT_OPTIONS}
                    />
                    <SelectField
                      label="Lighting"
                      icon={<Sun className="w-3 h-3" />}
                      value={lighting}
                      onChange={handleLightingChange}
                      options={LIGHTING_OPTIONS}
                    />
                    <SelectField
                      label="Camera / Lens"
                      icon={<Camera className="w-3 h-3" />}
                      value={camera}
                      onChange={setCamera}
                      options={CAMERA_OPTIONS}
                    />
                    <SelectField
                      label="Mood / Tone"
                      icon={<Zap className="w-3 h-3" />}
                      value={mood}
                      onChange={setMood}
                      options={MOOD_OPTIONS}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-widest block" style={{ color: 'rgba(197,160,89,0.7)' }}>
                        Action / Scene Beat (optional)
                      </label>
                      <input
                        type="text"
                        value={extraAction}
                        onChange={e => setExtraAction(e.target.value)}
                        placeholder="e.g., holding a drawn blade, wind sweeping tall grass..."
                        className="w-full px-3 py-2.5 rounded-lg border text-[11px] outline-none transition-all"
                        style={{
                          background: isDark ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.6)',
                          borderColor: 'rgba(197,160,89,0.2)',
                          color: 'inherit',
                        }}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-widest block" style={{ color: 'rgba(239,68,68,0.7)' }}>
                        Exclude / Negative (optional)
                      </label>
                      <input
                        type="text"
                        value={customNegative}
                        onChange={e => setCustomNegative(e.target.value)}
                        placeholder="e.g., glasses, hat, background crowd..."
                        className="w-full px-3 py-2.5 rounded-lg border text-[11px] outline-none transition-all"
                        style={{
                          background: isDark ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.6)',
                          borderColor: 'rgba(239,68,68,0.2)',
                          color: 'inherit',
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5">
                    <button
                      onClick={handleGenerate}
                      className="flex-1 py-4 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-[0.18em] transition-all active:scale-[0.98] flex items-center justify-center gap-2.5"
                      style={{
                        background: 'linear-gradient(135deg, #c5a059 0%, #8a6a2a 100%)',
                        boxShadow: '0 8px 32px rgba(197,160,89,0.3)',
                        color: '#000',
                      }}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Prompt</span>
                    </button>

                    <button
                      onClick={handleVariation}
                      title="Generate a fresh phrasing variation without changing selections"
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

                  {positiveOutput && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(197,160,89,0.2)' }}>
                        <div
                          className="flex items-center justify-between px-4 py-2.5 border-b"
                          style={{
                            borderColor: 'rgba(197,160,89,0.15)',
                            background: isDark ? 'rgba(197,160,89,0.06)' : 'rgba(197,160,89,0.08)',
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#c5a059' }}>
                              ✅ Positive Prompt ({promptStyle})
                            </span>
                            <span className="text-[8px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                              {unitCount} {promptStyle === 'tags' ? 'tags' : 'words'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={downloadPrompt}
                              className="flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-lg border transition-all"
                              style={{ color: '#c5a059', borderColor: 'rgba(197,160,89,0.3)' }}
                              title="Download as .txt"
                            >
                              <Download className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={copyPositive}
                              className="flex items-center gap-1 text-[9px] font-bold px-2.5 py-1 rounded-lg border transition-all"
                              style={copiedPos
                                ? { background: '#22c55e', color: '#fff', borderColor: '#22c55e' }
                                : { color: '#c5a059', borderColor: 'rgba(197,160,89,0.3)' }
                              }
                            >
                              {copiedPos ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
                            </button>
                          </div>
                        </div>
                        <div
                          className="p-4 text-xs leading-relaxed max-h-36 overflow-y-auto select-all"
                          style={{ color: isDark ? '#e2e8f0' : '#1f2937' }}
                        >
                          {positiveOutput}
                        </div>
                      </div>

                      <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(239,68,68,0.2)' }}>
                        <div
                          className="flex items-center justify-between px-4 py-2.5 border-b"
                          style={{
                            borderColor: 'rgba(239,68,68,0.12)',
                            background: isDark ? 'rgba(239,68,68,0.04)' : 'rgba(239,68,68,0.05)',
                          }}
                        >
                          <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#ef4444' }}>
                            ❌ Negative Prompt
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setShowNeg(p => !p)}
                              className="p-1 rounded transition-all"
                              style={{ color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)' }}
                            >
                              {showNeg ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={copyNegative}
                              className="flex items-center gap-1 text-[9px] font-bold px-2.5 py-1 rounded-lg border transition-all"
                              style={copiedNeg
                                ? { background: '#22c55e', color: '#fff', borderColor: '#22c55e' }
                                : { color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)' }
                              }
                            >
                              {copiedNeg ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
                            </button>
                          </div>
                        </div>
                        {showNeg && (
                          <div
                            className="p-4 text-[11px] font-mono leading-relaxed max-h-24 overflow-y-auto select-all"
                            style={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.45)' }}
                          >
                            {negativeOutput}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 text-[9px] font-mono" style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}>
                        {[
                          `Model: ${model.name}`,
                          `CFG: ${cfg}`,
                          `Steps: ${steps}`,
                          `Clip Skip: ${model.clipSkip}`,
                          `Sampler: ${model.sampler}`,
                        ].map((s, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 rounded-lg border"
                            style={{ borderColor: 'rgba(197,160,89,0.12)', background: 'rgba(197,160,89,0.04)' }}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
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
                  Prompt Matrix Guide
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