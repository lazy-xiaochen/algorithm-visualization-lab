import type { HighlightTone, StudioThemeId } from './types'

export interface ToneStyle {
  fill: string
  stroke: string
  text: string
  softFill: string
}

export interface StudioTheme {
  id: StudioThemeId
  name: string
  tagline: string
  dark: boolean
  bgStart: string
  bgMid: string
  bgEnd: string
  glowPrimary: string
  glowSecondary: string
  dotGrid?: string
  cardFill: string
  cardStroke: string
  cardShadow: string
  headerBg: string
  headerBorder: string
  titleText: string
  subtitleText: string
  captionBg: string
  captionStroke: string
  captionText: string
  codeBg: string
  codeStroke: string
  codeText: string
  codeMuted: string
  codeActiveBg: string
  codeActiveAccent: string
  edgeDefault: string
  edgeLabelBg: string
  edgeLabelText: string
  badgeBg: string
  badgeText: string
  watermarkText: string
  fontSans: string
  fontMono: string
  tones: Record<HighlightTone, ToneStyle>
  pointerPalette: string[]
}

const FONT_SANS = '"Inter", "PingFang SC", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif'
const FONT_MONO = '"JetBrains Mono", "Cascadia Mono", "Fira Code", Consolas, monospace'

export const STUDIO_THEMES: Record<StudioThemeId, StudioTheme> = {
  'studio-mist': {
    id: 'studio-mist',
    name: 'Studio Mist · 轻雾现代|Studio Mist',
    tagline: '年轻化清透渐变 · 默认主打|Modern crisp gradient · Default flagship',
    dark: false,
    bgStart: '#eef2ff',
    bgMid: '#f5f3ff',
    bgEnd: '#ecfeff',
    glowPrimary: 'rgba(99, 102, 241, 0.18)',
    glowSecondary: 'rgba(20, 184, 166, 0.16)',
    cardFill: '#ffffff',
    cardStroke: '#e2e8f0',
    cardShadow: 'rgba(15, 23, 42, 0.08)',
    headerBg: 'rgba(255, 255, 255, 0.86)',
    headerBorder: '#e2e8f0',
    titleText: '#0f172a',
    subtitleText: '#475569',
    captionBg: '#f8fafc',
    captionStroke: '#e2e8f0',
    captionText: '#1e293b',
    codeBg: '#0f172a',
    codeStroke: '#1e293b',
    codeText: '#e2e8f0',
    codeMuted: '#64748b',
    codeActiveBg: 'rgba(99, 102, 241, 0.28)',
    codeActiveAccent: '#818cf8',
    edgeDefault: '#94a3b8',
    edgeLabelBg: '#ffffff',
    edgeLabelText: '#334155',
    badgeBg: '#eef2ff',
    badgeText: '#4338ca',
    watermarkText: '#94a3b8',
    fontSans: FONT_SANS,
    fontMono: FONT_MONO,
    tones: {
      default: { fill: '#f8fafc', stroke: '#cbd5e1', text: '#0f172a', softFill: '#f1f5f9' },
      active: { fill: '#6366f1', stroke: '#4f46e5', text: '#ffffff', softFill: '#e0e7ff' },
      visited: { fill: '#14b8a6', stroke: '#0d9488', text: '#ffffff', softFill: '#ccfbf1' },
      path: { fill: '#f59e0b', stroke: '#d97706', text: '#ffffff', softFill: '#fef3c7' },
      accent: { fill: '#8b5cf6', stroke: '#7c3aed', text: '#ffffff', softFill: '#ede9fe' },
      danger: { fill: '#f43f5e', stroke: '#e11d48', text: '#ffffff', softFill: '#ffe4e6' },
      muted: { fill: '#cbd5e1', stroke: '#94a3b8', text: '#334155', softFill: '#e2e8f0' },
    },
    pointerPalette: ['#6366f1', '#14b8a6', '#f59e0b', '#ec4899', '#8b5cf6', '#0ea5e9'],
  },

  'midnight-neon': {
    id: 'midnight-neon',
    name: 'Midnight Neon · 极客暗夜|Midnight Neon',
    tagline: '深邃蓝黑高对比 · 视频/暗黑博客|Deep dark contrast · Video & dark blogs',
    dark: true,
    bgStart: '#070b14',
    bgMid: '#0f172a',
    bgEnd: '#111827',
    glowPrimary: 'rgba(56, 189, 248, 0.16)',
    glowSecondary: 'rgba(168, 85, 247, 0.16)',
    cardFill: '#111827',
    cardStroke: '#243247',
    cardShadow: 'rgba(0, 0, 0, 0.45)',
    headerBg: 'rgba(17, 24, 39, 0.88)',
    headerBorder: '#1f2937',
    titleText: '#f8fafc',
    subtitleText: '#94a3b8',
    captionBg: '#162033',
    captionStroke: '#26344a',
    captionText: '#e2e8f0',
    codeBg: '#090f1c',
    codeStroke: '#1e293b',
    codeText: '#e2e8f0',
    codeMuted: '#64748b',
    codeActiveBg: 'rgba(56, 189, 248, 0.22)',
    codeActiveAccent: '#38bdf8',
    edgeDefault: '#475569',
    edgeLabelBg: '#0f172a',
    edgeLabelText: '#cbd5e1',
    badgeBg: 'rgba(56, 189, 248, 0.16)',
    badgeText: '#7dd3fc',
    watermarkText: '#64748b',
    fontSans: FONT_SANS,
    fontMono: FONT_MONO,
    tones: {
      default: { fill: '#1e293b', stroke: '#334155', text: '#f1f5f9', softFill: '#162033' },
      active: { fill: '#38bdf8', stroke: '#0ea5e9', text: '#082f49', softFill: 'rgba(56,189,248,0.22)' },
      visited: { fill: '#34d399', stroke: '#10b981', text: '#064e3b', softFill: 'rgba(52,211,153,0.2)' },
      path: { fill: '#fbbf24', stroke: '#f59e0b', text: '#451a03', softFill: 'rgba(251,191,36,0.22)' },
      accent: { fill: '#a78bfa', stroke: '#8b5cf6', text: '#2e1065', softFill: 'rgba(167,139,250,0.22)' },
      danger: { fill: '#fb7185', stroke: '#f43f5e', text: '#4c0519', softFill: 'rgba(251,113,133,0.22)' },
      muted: { fill: '#334155', stroke: '#475569', text: '#94a3b8', softFill: '#1e293b' },
    },
    pointerPalette: ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c'],
  },

  'paper-academic': {
    id: 'paper-academic',
    name: 'Paper Academic · 学术清爽白|Paper Academic',
    tagline: '严谨矢量质感 · 论文与答辩 PPT|Clean vector clarity · Papers & slides',
    dark: false,
    bgStart: '#f8fafc',
    bgMid: '#ffffff',
    bgEnd: '#f1f5f9',
    glowPrimary: 'rgba(37, 99, 235, 0.05)',
    glowSecondary: 'rgba(15, 23, 42, 0.04)',
    cardFill: '#ffffff',
    cardStroke: '#cbd5e1',
    cardShadow: 'rgba(15, 23, 42, 0.05)',
    headerBg: '#ffffff',
    headerBorder: '#e2e8f0',
    titleText: '#0f172a',
    subtitleText: '#475569',
    captionBg: '#f8fafc',
    captionStroke: '#cbd5e1',
    captionText: '#0f172a',
    codeBg: '#f8fafc',
    codeStroke: '#cbd5e1',
    codeText: '#0f172a',
    codeMuted: '#64748b',
    codeActiveBg: '#dbeafe',
    codeActiveAccent: '#2563eb',
    edgeDefault: '#64748b',
    edgeLabelBg: '#ffffff',
    edgeLabelText: '#0f172a',
    badgeBg: '#eff6ff',
    badgeText: '#1d4ed8',
    watermarkText: '#94a3b8',
    fontSans: FONT_SANS,
    fontMono: FONT_MONO,
    tones: {
      default: { fill: '#ffffff', stroke: '#334155', text: '#0f172a', softFill: '#f8fafc' },
      active: { fill: '#2563eb', stroke: '#1d4ed8', text: '#ffffff', softFill: '#dbeafe' },
      visited: { fill: '#15803d', stroke: '#166534', text: '#ffffff', softFill: '#dcfce7' },
      path: { fill: '#d97706', stroke: '#b45309', text: '#ffffff', softFill: '#fef3c7' },
      accent: { fill: '#7c3aed', stroke: '#6d28d9', text: '#ffffff', softFill: '#ede9fe' },
      danger: { fill: '#dc2626', stroke: '#b91c1c', text: '#ffffff', softFill: '#fee2e2' },
      muted: { fill: '#e2e8f0', stroke: '#94a3b8', text: '#475569', softFill: '#f1f5f9' },
    },
    pointerPalette: ['#2563eb', '#15803d', '#d97706', '#dc2626', '#7c3aed', '#0891b2'],
  },

  'sketch-warm': {
    id: 'sketch-warm',
    name: 'Sketch Warm · 温暖笔记风|Sketch Warm',
    tagline: '纸纹暖调 · Notion / Obsidian 笔记|Warm paper feel · Notion & Obsidian',
    dark: false,
    bgStart: '#faf6ef',
    bgMid: '#f7f1e6',
    bgEnd: '#f2eadc',
    glowPrimary: 'rgba(217, 107, 67, 0.1)',
    glowSecondary: 'rgba(59, 130, 104, 0.1)',
    dotGrid: '#dfd4c2',
    cardFill: '#fffdf9',
    cardStroke: '#ded2bf',
    cardShadow: 'rgba(69, 49, 28, 0.08)',
    headerBg: '#fffdf9',
    headerBorder: '#e5dac7',
    titleText: '#2c241e',
    subtitleText: '#6f6052',
    captionBg: '#f6efe3',
    captionStroke: '#dfd3be',
    captionText: '#2c241e',
    codeBg: '#2c241e',
    codeStroke: '#44382f',
    codeText: '#f6efe3',
    codeMuted: '#a69686',
    codeActiveBg: 'rgba(217, 107, 67, 0.28)',
    codeActiveAccent: '#e7855e',
    edgeDefault: '#8c7a69',
    edgeLabelBg: '#fffdf9',
    edgeLabelText: '#3e3228',
    badgeBg: '#f3e5d0',
    badgeText: '#8c4424',
    watermarkText: '#9c8b79',
    fontSans: FONT_SANS,
    fontMono: FONT_MONO,
    tones: {
      default: { fill: '#fffdf9', stroke: '#b8a997', text: '#2c241e', softFill: '#f6efe3' },
      active: { fill: '#d96b43', stroke: '#b8522d', text: '#ffffff', softFill: '#fbe2d7' },
      visited: { fill: '#3b8268', stroke: '#2c6650', text: '#ffffff', softFill: '#d8efe6' },
      path: { fill: '#d49a2a', stroke: '#ad7a18', text: '#ffffff', softFill: '#f9eccb' },
      accent: { fill: '#7e5a9b', stroke: '#63437d', text: '#ffffff', softFill: '#eae0f2' },
      danger: { fill: '#c84b59', stroke: '#a13541', text: '#ffffff', softFill: '#f8dce0' },
      muted: { fill: '#e5dac7', stroke: '#b8a997', text: '#6f6052', softFill: '#efe6d8' },
    },
    pointerPalette: ['#d96b43', '#3b8268', '#d49a2a', '#7e5a9b', '#c84b59', '#3b738f'],
  },
}

export const STUDIO_THEME_IDS: StudioThemeId[] = [
  'studio-mist',
  'midnight-neon',
  'paper-academic',
  'sketch-warm',
]

export function getStudioTheme(id: StudioThemeId): StudioTheme {
  return STUDIO_THEMES[id] ?? STUDIO_THEMES['studio-mist']
}

export function resolveTone(
  theme: StudioTheme,
  tone: HighlightTone = 'default',
  customColor?: string,
): ToneStyle {
  if (customColor && /^#[0-9a-f]{3,8}$/i.test(customColor.trim())) {
    const hex = customColor.trim()
    return {
      fill: hex,
      stroke: hex,
      text: isLightHex(hex) ? '#0f172a' : '#ffffff',
      softFill: hex + '26',
    }
  }
  return theme.tones[tone] ?? theme.tones.default
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean.slice(0, 6)
  if (full.length !== 6) return false
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.65
}
