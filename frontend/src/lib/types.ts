export type MoodLabel = 'happy' | 'sad' | 'tense' | 'calm' | 'energetic' | 'melancholic'

export interface MoodData {
  label: MoodLabel
  energy: number      // 0–1
  valence: number     // 0–1 (positive/negative)
  tension: number     // 0–1
  confidence: number  // 0–1
  colors?: MoodColors
  source?: 'huggingface' | 'local-heuristic' | 'browser-analysis' | 'manual'
  rawEmotion?: string
}

export interface MoodColors {
  primary: string
  secondary: string
  accent: string
  bg: string
}

export interface BeatData {
  bpm: number
  beat: boolean
  energy: number
  timestamp: number
}

export interface DrawingShape {
  id: string
  points: { x: number; y: number }[]
  color: string
  lineWidth: number
  createdAt: number
}

export interface FrequencyBand {
  bass: number      // 20–250 Hz
  mid: number       // 250–4000 Hz
  high: number      // 4000–20000 Hz
}

export const MOOD_PALETTES: Record<MoodLabel, MoodColors> = {
  happy: {
    primary: '#EF9F27',
    secondary: '#F2C542',
    accent: '#FF6B35',
    bg: '#0f0900',
  },
  energetic: {
    primary: '#FF4D6D',
    secondary: '#FF8C00',
    accent: '#FFD60A',
    bg: '#0f0008',
  },
  sad: {
    primary: '#4CC9F0',
    secondary: '#4361EE',
    accent: '#7B2D8B',
    bg: '#00050f',
  },
  melancholic: {
    primary: '#7B2FBE',
    secondary: '#5A189A',
    accent: '#3A0CA3',
    bg: '#04000f',
  },
  tense: {
    primary: '#E63946',
    secondary: '#FF4D6D',
    accent: '#FF6B35',
    bg: '#0f0000',
  },
  calm: {
    primary: '#2EC4B6',
    secondary: '#3BCEAC',
    accent: '#A8DADC',
    bg: '#000a09',
  },
}

export function getMoodColors(label: MoodLabel): MoodColors {
  return MOOD_PALETTES[label] || MOOD_PALETTES.calm
}
