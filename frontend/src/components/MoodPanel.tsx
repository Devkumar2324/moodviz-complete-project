'use client'

import type { MoodData, MoodLabel } from '@/lib/types'
import { getMoodColors, MOOD_PALETTES } from '@/lib/types'

interface Props {
  mood: MoodData
  isAnalyzing: boolean
  beatIntensity: number
  isPlaying: boolean
  hasAudio: boolean
  onMoodOverride: (label: MoodLabel) => void
}

const MOOD_ICONS: Record<MoodLabel, string> = {
  happy: '☀️',
  energetic: '⚡',
  sad: '🌧️',
  melancholic: '🌙',
  tense: '🔥',
  calm: '🌊',
}

const MOOD_DESC: Record<MoodLabel, string> = {
  happy: 'Bright energy, positive vibes',
  energetic: 'High intensity, driving beat',
  sad: 'Deep waves, cool tones',
  melancholic: 'Introspective, slow drift',
  tense: 'Sharp spikes, electric',
  calm: 'Smooth breathing forms',
}

export default function MoodPanel({ mood, isAnalyzing, beatIntensity, isPlaying, hasAudio, onMoodOverride }: Props) {
  const colors = getMoodColors(mood.label)

  const Bar = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <div className="mb-3">
      <div className="flex justify-between mb-1">
        <span className="text-xs text-white/40">{label}</span>
        <span className="text-xs text-white/40">{Math.round(value * 100)}%</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div className="h-full rounded-full transition-all duration-500"
             style={{ width: `${value * 100}%`, background: color }} />
      </div>
    </div>
  )

  const SOURCE_LABELS: Record<string, { text: string; color: string; icon: string }> = {
    huggingface: { text: 'HuggingFace AI', color: '#5DCAA5', icon: '🤖' },
    'browser-analysis': { text: 'Browser Audio Analysis', color: '#85B7EB', icon: '🎚️' },
    'local-heuristic': { text: 'Local Heuristic', color: '#F09595', icon: '⚙️' },
    manual: { text: 'Manual Override', color: '#AFA9EC', icon: '👆' },
  }

  return (
    <div className="p-4">
      {/* Current mood display */}
      <div className="mb-6">
        <p className="text-xs text-white/30 uppercase tracking-widest mb-3">Detected Mood</p>
        <div className="rounded-xl p-4 text-center"
             style={{ background: `${colors.primary}11`, border: `1px solid ${colors.primary}22` }}>
          <div className="text-3xl mb-2">{MOOD_ICONS[mood.label]}</div>
          <div className="text-lg font-medium capitalize text-white/90">{mood.label}</div>
          <div className="text-xs text-white/40 mt-1">{MOOD_DESC[mood.label]}</div>
          {mood.confidence > 0 && (
            <div className="mt-2 text-xs" style={{ color: colors.primary }}>
              {Math.round(mood.confidence * 100)}% confidence
            </div>
          )}
          {mood.rawEmotion && (
            <div className="mt-1 text-xs text-white/30 capitalize">
              raw signal: {mood.rawEmotion}
            </div>
          )}
          {mood.source && SOURCE_LABELS[mood.source] && (
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs"
                 style={{
                   background: `${SOURCE_LABELS[mood.source].color}1a`,
                   border: `1px solid ${SOURCE_LABELS[mood.source].color}44`,
                   color: SOURCE_LABELS[mood.source].color,
                 }}>
              <span>{SOURCE_LABELS[mood.source].icon}</span>
              <span>{SOURCE_LABELS[mood.source].text}</span>
            </div>
          )}
        </div>
      </div>

      {/* Audio metrics */}
      <div className="mb-6">
        <p className="text-xs text-white/30 uppercase tracking-widest mb-3">Audio Metrics</p>
        <Bar label="Energy" value={mood.energy} color={colors.primary} />
        <Bar label="Valence" value={mood.valence} color={colors.secondary} />
        <Bar label="Tension" value={mood.tension} color="#E24B4A" />
        {isPlaying && (
          <Bar label="Beat" value={beatIntensity} color={colors.accent} />
        )}
      </div>

      {/* Beat pulse indicator */}
      {isPlaying && (
        <div className="mb-6">
          <p className="text-xs text-white/30 uppercase tracking-widest mb-3">Live Beat</p>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full transition-all duration-75"
                 style={{
                   background: colors.primary,
                   transform: `scale(${1 + beatIntensity * 2})`,
                   boxShadow: `0 0 ${beatIntensity * 20}px ${colors.primary}`,
                 }} />
            <div className="flex-1 h-8 rounded-lg overflow-hidden relative"
                 style={{ background: 'rgba(255,255,255,0.04)' }}>
              <div className="absolute inset-y-0 left-0 transition-all duration-75 rounded-lg"
                   style={{ width: `${beatIntensity * 100}%`, background: `${colors.primary}44` }} />
              <div className="absolute inset-0 flex items-center px-2">
                <span className="text-xs text-white/40">
                  {beatIntensity > 0.5 ? '🥁 Beat!' : 'Listening...'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual mood override */}
      <div>
        <p className="text-xs text-white/30 uppercase tracking-widest mb-3">
          {hasAudio ? 'Override Mood' : 'Demo Mood'}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(MOOD_PALETTES) as MoodLabel[]).map(label => {
            const c = getMoodColors(label)
            const isActive = mood.label === label
            return (
              <button
                key={label}
                onClick={() => onMoodOverride(label)}
                className="px-2 py-2 rounded-lg text-xs capitalize transition-all text-left flex items-center gap-2"
                style={{
                  background: isActive ? `${c.primary}22` : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${isActive ? c.primary + '66' : 'rgba(255,255,255,0.06)'}`,
                  color: isActive ? c.primary : 'rgba(255,255,255,0.5)',
                }}
              >
                <span>{MOOD_ICONS[label]}</span>
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Drawing tips */}
      <div className="mt-6 p-3 rounded-lg text-xs text-white/30 leading-relaxed"
           style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        💡 Turn on <strong className="text-white/50">Draw Mode</strong> to paint shapes that animate to the beat!
      </div>
    </div>
  )
}
