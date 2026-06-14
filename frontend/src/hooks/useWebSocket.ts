'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import type { BeatData } from '@/lib/types'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000'

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false)
  const [beatData, setBeatData] = useState<BeatData | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<NodeJS.Timeout>()

  const connectWs = useCallback(() => {
    // Clean up existing connection
    if (wsRef.current) {
      wsRef.current.close()
    }

    try {
      const ws = new WebSocket(WS_URL)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        console.log('WebSocket connected')
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'beat') {
            setBeatData({
              bpm: data.bpm || 120,
              beat: data.beat || false,
              energy: data.energy || 0.5,
              timestamp: Date.now(),
            })
          }
        } catch {
          // ignore parse errors
        }
      }

      ws.onclose = () => {
        setIsConnected(false)
        // Auto-reconnect after 3s
        reconnectTimer.current = setTimeout(() => {
          if (wsRef.current?.readyState === WebSocket.CLOSED) {
            connectWs()
          }
        }, 3000)
      }

      ws.onerror = () => {
        setIsConnected(false)
        ws.close()
      }
    } catch {
      setIsConnected(false)
    }
  }, [])

  const sendBeat = useCallback((data: Partial<BeatData>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'beat', ...data }))
    }
  }, [])

  useEffect(() => {
    return () => {
      clearTimeout(reconnectTimer.current)
      wsRef.current?.close()
    }
  }, [])

  return { isConnected, beatData, connectWs, sendBeat }
}
