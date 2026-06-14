'use client'

import { useRef, useState, useCallback } from 'react'

interface Props {
  onUpload: (file: File) => void
  isAnalyzing: boolean
}

export default function UploadZone({ onUpload, isAnalyzing }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('audio/')) {
      alert('Please upload an audio file (MP3, WAV, OGG, etc.)')
      return
    }
    onUpload(file)
  }, [onUpload])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = () => setIsDragging(false)
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  if (isAnalyzing) {
    return (
      <div className="text-center p-10">
        <div className="text-4xl mb-4 float">🎵</div>
        <p className="text-white/60 text-sm">Analyzing your music...</p>
        <div className="mt-4 flex justify-center gap-1">
          {[0, 1, 2, 3, 4].map(i => (
            <div key={i} className="w-1 bg-white/40 rounded-full"
                 style={{
                   height: '20px',
                   animation: `bounce 1s ease-in-out ${i * 0.1}s infinite alternate`,
                 }} />
          ))}
        </div>
        <style>{`
          @keyframes bounce { from { transform: scaleY(0.3); } to { transform: scaleY(1); } }
        `}</style>
      </div>
    )
  }

  return (
    <div
      className={`upload-area rounded-2xl p-10 text-center cursor-pointer transition-all backdrop-blur-sm ${isDragging ? 'drag-over' : ''}`}
      style={{
        background: 'rgba(0,0,0,0.6)',
        minWidth: 320,
      }}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onClick={() => inputRef.current?.click()}
    >
      <div className="text-5xl mb-4">🎧</div>
      <h2 className="text-lg font-medium text-white/80 mb-2">Drop your music here</h2>
      <p className="text-sm text-white/40 mb-6">MP3, WAV, OGG, FLAC supported</p>
      <button
        className="px-5 py-2.5 rounded-xl text-sm font-medium transition-all hover:opacity-90 active:scale-95"
        style={{
          background: 'rgba(239,159,39,0.9)',
          color: '#0f0900',
        }}
        onClick={e => { e.stopPropagation(); inputRef.current?.click() }}
      >
        Choose File
      </button>
      <p className="text-xs text-white/20 mt-4">Or try demo mode → click any mood in the panel</p>
      <input
        ref={inputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={onChange}
      />
    </div>
  )
}
