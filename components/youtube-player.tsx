"use client"

import { useEffect, useRef, useState } from "react"

declare global {
  interface Window {
    YT: any
    onYouTubeIframeAPIReady: () => void
  }
}

type YouTubePlayerProps = {
  videoId: string
  isPlaying: boolean
  onTimeUpdate: (time: number) => void
  onEnded: () => void
  onReady: (duration: number) => void
  seekTo?: number
}

export function YouTubePlayer({ videoId, isPlaying, onTimeUpdate, onEnded, onReady, seekTo }: YouTubePlayerProps) {
  const playerRef = useRef<any>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isAPIReady, setIsAPIReady] = useState(false)
  const [playerReady, setPlayerReady] = useState(false)
  const timeUpdateInterval = useRef<NodeJS.Timeout | null>(null)
  const lastSeekTo = useRef<number | undefined>(undefined)

  // Load YouTube IFrame API
  useEffect(() => {
    if (window.YT && window.YT.Player && typeof window.YT.Player === 'function') {
      setIsAPIReady(true)
      return
    }

    // Load the YouTube IFrame API script
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    const firstScriptTag = document.getElementsByTagName('script')[0]
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag)

    window.onYouTubeIframeAPIReady = () => {
      setIsAPIReady(true)
    }
  }, [])

  // Create player when API is ready
  useEffect(() => {
    if (!isAPIReady || !containerRef.current || !window.YT || !window.YT.Player) return

    // Creating YouTube player

    // Create new player
    playerRef.current = new window.YT.Player(containerRef.current, {
      height: '80',
      width: '120',
      videoId: videoId,
      playerVars: {
        autoplay: isPlaying ? 1 : 0,
        controls: 0,
        disablekb: 1,
        enablejsapi: 1,
        fs: 0,
        iv_load_policy: 3,
        modestbranding: 1,
        playsinline: 0,
        rel: 0,
        showinfo: 0,
        mute: 0,
        autohide: 1,
        wmode: 'opaque',
        html5: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (event: any) => {
          if (event.target && typeof event.target.getDuration === 'function') {
            const duration = event.target.getDuration()
            setPlayerReady(true)
            onReady(Math.floor(duration))
          }
        },
        onStateChange: (event: any) => {
          if (window.YT && window.YT.PlayerState) {
            if (event.data === window.YT.PlayerState.ENDED) {
              onEnded()
            } else if (event.data === window.YT.PlayerState.PLAYING) {
              if (!timeUpdateInterval.current) {
                timeUpdateInterval.current = setInterval(() => {
                  if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
                    const currentTime = Math.floor(playerRef.current.getCurrentTime())
                    onTimeUpdate(currentTime)
                  }
                }, 1000)
              }
            } else if (event.data === window.YT.PlayerState.PAUSED || event.data === window.YT.PlayerState.BUFFERING) {
              if (timeUpdateInterval.current) {
                clearInterval(timeUpdateInterval.current)
                timeUpdateInterval.current = null
              }
            }
          }
        },
        onError: (error: any) => {
          console.error('YouTube Player Error:', error)
        }
      }
    })

    return () => {
      if (timeUpdateInterval.current) {
        clearInterval(timeUpdateInterval.current)
        timeUpdateInterval.current = null
      }
    }
  }, [isAPIReady]) // Only create player once when API is ready

  // Load new video when videoId changes (without destroying player)
  useEffect(() => {
    if (!playerReady || !playerRef.current || !videoId) return

    // Loading new video
    lastSeekTo.current = undefined

    if (typeof playerRef.current.loadVideoById === 'function') {
      playerRef.current.loadVideoById(videoId)
    }
  }, [videoId, playerReady])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeUpdateInterval.current) {
        clearInterval(timeUpdateInterval.current)
        timeUpdateInterval.current = null
      }
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        playerRef.current.destroy()
        playerRef.current = null
      }
    }
  }, [])

  // Handle play/pause
  useEffect(() => {
    if (!playerReady || !playerRef.current) return

    // Play/pause triggered

    if (isPlaying) {
      if (typeof playerRef.current.playVideo === 'function') {
        playerRef.current.playVideo()
      }
    } else {
      if (typeof playerRef.current.pauseVideo === 'function') {
        playerRef.current.pauseVideo()
      }
    }
  }, [isPlaying, playerReady])

  // Handle seeking
  useEffect(() => {
    if (!playerReady || !playerRef.current || seekTo === undefined || seekTo === lastSeekTo.current) return

    if (typeof playerRef.current.seekTo === 'function') {
      playerRef.current.seekTo(seekTo, true)
      lastSeekTo.current = seekTo
      onTimeUpdate(seekTo)
    }
  }, [seekTo, playerReady, onTimeUpdate])

  return (
    <div className="fixed -top-full -left-full pointer-events-none z-0 opacity-0">
      <div
        ref={containerRef}
        className="border-0"
        style={{
          width: '1px',
          height: '1px',
        }}
      />
    </div>
  )
}
