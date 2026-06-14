'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import VisualizerCanvas from '@/components/VisualizerCanvas'
import DrawingCanvas from '@/components/DrawingCanvas'
import UploadZone from '@/components/UploadZone'
import MoodPanel from '@/components/MoodPanel'
import AudioPlayer from '@/components/AudioPlayer'
import { useMoodAnalysis } from '@/hooks/useMoodAnalysis'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useAudioAnalyzer } from '@/hooks/useAudioAnalyzer'
import type { MoodData, DrawingShape } from '@/lib/types'

export default function HomePage() {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [isDrawingMode, setIsDrawingMode] = useState(false)
  const [shapes, setShapes] = useState<DrawingShape[]>([])
  const [isPlaying, setIsPlaying] = useState(false)

  const { mood, isAnalyzing, analyzeMood, setMoodManually, error } = useMoodAnalysis()
  const { beatData, connectWs, isConnected } = useWebSocket()
  const { beatIntensity, frequencyData, startAnalysis, stopAnalysis } = useAudioAnalyzer()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = useCallback(async (file: File) => {
    // Revoke previous object URL to avoid memory leaks when swapping songs
    setAudioUrl(prevUrl => {
      if (prevUrl) URL.revokeObjectURL(prevUrl)
      return null
    })

    stopAnalysis()
    setIsPlaying(false)
    setAudioFile(file)

    const url = URL.createObjectURL(file)
    setAudioUrl(url)

    // Start mood analysis (in-browser + optional backend AI)
    await analyzeMood(file)

    // Connect WebSocket for real-time beat sync
    connectWs()
  }, [analyzeMood, connectWs, stopAnalysis])

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileUpload(file)
    // Reset the input so selecting the same file again still triggers onChange
    e.target.value = ''
  }, [handleFileUpload])

  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  // Clean up the object URL when the component unmounts
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  const handlePlayPause = useCallback((playing: boolean, audioElement?: HTMLAudioElement) => {
    setIsPlaying(playing)
    if (playing && audioElement) {
      startAnalysis(audioElement)
    } else {
      stopAnalysis()
    }
  }, [startAnalysis, stopAnalysis])

  const handleAddShape = useCallback((shape: DrawingShape) => {
    setShapes(prev => [...prev, shape])
  }, [])

  const handleClearShapes = useCallback(() => {
    setShapes([])
  }, [])

  const currentMood = mood || { label: 'calm', energy: 0.3, valence: 0.6, tension: 0.1, confidence: 0 }

  return (
    <main className="min-h-screen flex flex-col" style={{ background: '#0a0a14' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
               style={{ background: 'rgba(239,159,39,0.15)', border: '1px solid rgba(239,159,39,0.3)' }}>
            🎵
          </div>
          <h1 className="text-lg font-semibold text-white/90">MoodViz</h1>
          <span className="text-xs text-white/30 font-mono">AI Music Visualizer</span>
        </div>
        <div className="flex items-center gap-3">
          {isConnected && (
            <div className="flex items-center gap-2 text-xs text-white/40">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
              Live
            </div>
          )}
          {audioFile && (
            <button
              onClick={triggerFilePicker}
              className="px-3 py-1.5 rounded-lg text-sm transition-all hover:text-white/80"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)' }}
            >
              🔄 New Song
            </button>
          )}
          <button
            onClick={() => setIsDrawingMode(m => !m)}
            className="px-3 py-1.5 rounded-lg text-sm transition-all"
            style={{
              background: isDrawingMode ? 'rgba(239,159,39,0.2)' : 'rgba(255,255,255,0.05)',
              border: `1px solid ${isDrawingMode ? 'rgba(239,159,39,0.5)' : 'rgba(255,255,255,0.1)'}`,
              color: isDrawingMode ? '#EF9F27' : 'rgba(255,255,255,0.6)',
            }}
          >
            ✏️ {isDrawingMode ? 'Drawing On' : 'Draw Mode'}
          </button>
          {shapes.length > 0 && (
            <button
              onClick={handleClearShapes}
              className="px-3 py-1.5 rounded-lg text-sm text-white/40 transition-all hover:text-white/60"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              Clear
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={handleFileInputChange}
          />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main canvas area */}
        <div className="flex-1 flex flex-col relative">
          {/* Canvas stack */}
          <div className="relative flex-1" style={{ minHeight: 0 }}>
            {/* Background visualizer */}
            <VisualizerCanvas
              mood={currentMood}
              isPlaying={isPlaying}
              beatIntensity={beatIntensity}
              frequencyData={frequencyData}
              beatData={beatData}
            />
            {/* Drawing overlay */}
            {isDrawingMode && (
              <DrawingCanvas
                mood={currentMood}
                isPlaying={isPlaying}
                beatIntensity={beatIntensity}
                shapes={shapes}
                onAddShape={handleAddShape}
              />
            )}
            {/* Upload overlay when no file */}
            {!audioFile && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <UploadZone onUpload={handleFileUpload} isAnalyzing={isAnalyzing} />
              </div>
            )}
            {/* Analysis overlay */}
            {isAnalyzing && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
                <div className="px-4 py-2 rounded-full text-sm text-white/80 backdrop-blur-sm"
                     style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  🤖 Analyzing mood...
                </div>
              </div>
            )}
            {error && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
                <div className="px-4 py-2 rounded-full text-sm text-red-400 backdrop-blur-sm"
                     style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(239,68,68,0.3)' }}>
                  ⚠️ {error} — using demo mode
                </div>
              </div>
            )}
          </div>

          {/* Audio player bar */}
          {audioFile && audioUrl && (
            <AudioPlayer
              key={audioUrl}
              file={audioFile}
              url={audioUrl}
              mood={currentMood}
              onPlayPause={handlePlayPause}
            />
          )}
        </div>

        {/* Right panel */}
        <aside className="w-64 flex-shrink-0 border-l border-white/5 overflow-y-auto"
               style={{ background: 'rgba(10,10,20,0.8)' }}>
          <MoodPanel
            mood={currentMood}
            isAnalyzing={isAnalyzing}
            beatIntensity={beatIntensity}
            isPlaying={isPlaying}
            hasAudio={!!audioFile}
            onMoodOverride={(label) => {
              setMoodManually(label)
            }}
          />
        </aside>
      </div>
    </main>
  )
}
