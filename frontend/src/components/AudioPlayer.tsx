'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import type { MoodData } from '@/lib/types'
import { getMoodColors } from '@/lib/types'

interface Props {
  file: File
  url: string
  mood: MoodData
  onPlayPause: (playing: boolean, audio?: HTMLAudioElement) => void
}

export default function AudioPlayer({ file, url, mood, onPlayPause }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)

  const colors = getMoodColors(mood.label)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = volume

    const onLoaded = () => setDuration(audio.duration)
    const onTime = () => setCurrentTime(audio.currentTime)
    const onEnded = () => { setIsPlaying(false); onPlayPause(false) }

    audio.addEventListener('loadedmetadata', onLoaded)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('ended', onEnded)
    }
  }, [onPlayPause, volume])

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
      onPlayPause(false)
    } else {
      await audio.play()
      setIsPlaying(true)
      onPlayPause(true, audio)
    }
  }, [isPlaying, onPlayPause])

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current
    if (!audio) return
    const t = Number(e.target.value)
    audio.currentTime = t
    setCurrentTime(t)
  }

  const changeVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value)
    setVolume(v)
    if (audioRef.current) audioRef.current.volume = v
  }

  const fmt = (s: number) => {
    const m = Math.floor(s / 60)
    return `${m}:${Math.floor(s % 60).toString().padStart(2, '0')}`
  }

  return (
    <div className="flex-shrink-0 px-4 py-3 border-t border-white/5"
         style={{ background: 'rgba(5,5,15,0.95)', backdropFilter: 'blur(10px)' }}>
      <audio ref={audioRef} src={url} preload="metadata" />

      <div className="flex items-center gap-4">
        {/* Play/Pause */}
        <button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-95"
          style={{
            background: colors.primary,
            boxShadow: isPlaying ? `0 0 20px ${colors.primary}66` : 'none',
          }}
        >
          <span className="text-black text-sm font-bold">
            {isPlaying ? '⏸' : '▶'}
          </span>
        </button>

        {/* Track info */}
        <div className="flex-shrink-0 w-36 hidden sm:block">
          <p className="text-sm text-white/80 truncate">{file.name.replace(/\.[^/.]+$/, '')}</p>
          <p className="text-xs text-white/30">{fmt(currentTime)} / {fmt(duration)}</p>
        </div>

        {/* Seek bar */}
        <div className="flex-1 flex items-center gap-2">
          <span className="text-xs text-white/30 sm:hidden">{fmt(currentTime)}</span>
          <div className="flex-1 relative h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.1)' }}>
            <div className="absolute inset-y-0 left-0 rounded-full transition-all"
                 style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%`, background: colors.primary }} />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={seek}
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
              style={{ height: '100%' }}
            />
          </div>
          <span className="text-xs text-white/30 sm:hidden">{fmt(duration)}</span>
        </div>

        {/* Volume */}
        <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
          <span className="text-xs text-white/30">🔊</span>
          <input
            type="range" min={0} max={1} step={0.01}
            value={volume} onChange={changeVolume}
            className="w-16 accent-white"
          />
        </div>

        {/* Mood badge */}
        <div className="flex-shrink-0 px-2 py-1 rounded-full text-xs font-medium capitalize"
             style={{ background: colors.primary + '22', color: colors.primary, border: `1px solid ${colors.primary}44` }}>
          {mood.label}
        </div>
      </div>
    </div>
  )
}
