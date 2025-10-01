import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import type { Song } from "@/app/page"

type PlayerScreenProps = {
  song: Song
  isPlaying: boolean
  currentTime: number
  onPlayPause: () => void
  onProgressChange: (value: number) => void
  onNext: () => void
  onPrevious: () => void
  onBack: () => void
  repeatMode: 'off' | 'one' | 'all' | 'shuffle'
  onToggleRepeat: () => void
  isFavorite: boolean
  onToggleFavorite: () => void
}

export function PlayerScreen({
  song,
  isPlaying,
  currentTime,
  onPlayPause,
  onProgressChange,
  onNext,
  onPrevious,
  onBack,
  repeatMode,
  onToggleRepeat,
  isFavorite,
  onToggleFavorite,
}: PlayerScreenProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="relative h-screen w-full bg-gradient-to-b from-[#8B5A5A] via-[#6B4444] to-[#4A3333]">
      {/* Fondo degradado adicional */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/10 to-black/20 z-0" />

      {/* Contenedor principal */}
      <div className="relative z-10 flex flex-col h-full justify-between overflow-y-auto">
        {/* Header */}
        <header className="flex items-center justify-between px-4 sm:px-6 pt-4 pb-2 z-10">
          <Button variant="ghost" size="icon" className="text-white/90 hover:bg-white/10" onClick={onBack}>
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </Button>
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex flex-col items-center">
              <span className="text-sm sm:text-base font-medium text-white">Canciones</span>
              <div className="mt-1 h-0.5 w-full bg-white rounded-full" />
            </div>
            <span className="text-sm sm:text-base text-white/50">Letra</span>
          </div>
          <Button variant="ghost" size="icon" className="text-white/90 hover:bg-white/10">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </Button>
        </header>

        {/* Album Art */}
        <div className="flex items-center justify-center px-4 sm:px-8 md:px-10 py-4 flex-shrink-0">
          <div className="aspect-square w-full max-w-xs rounded-3xl bg-gradient-to-br from-[#E89BA7] via-[#E8A77D] to-[#B89FD4] shadow-2xl flex items-center justify-center">
            <svg className="h-24 w-24 text-white/40" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
            </svg>
          </div>
        </div>

        {/* Action Icons */}
        <div className="flex items-center justify-center gap-8 sm:gap-12 md:gap-16 px-4 sm:px-6 md:px-8 pb-4 z-10">
          {/* Botones como los tenías: like, shuffle, etc. */}
        </div>

        {/* Progress Bar */}
        <div className="flex flex-col px-4 sm:px-6 md:px-8 pb-4 z-10">
          {song.type === "youtube" ? (
            // Barra roja interactiva para YouTube
            <div
              className="relative w-full h-3 bg-white/20 rounded-full overflow-hidden cursor-pointer group"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const clickX = e.clientX - rect.left
                const percentage = clickX / rect.width
                const newTime = Math.floor(percentage * song.duration)
                onProgressChange(newTime)
              }}
            >
              <div
                className="absolute left-0 top-0 h-full bg-red-500 transition-all duration-300 ease-linear group-hover:bg-red-400"
                style={{
                  width: `${song.duration > 0 ? (currentTime / song.duration) * 100 : 0}%`
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              {/* Indicador de progreso */}
              <div
                className="absolute top-1/2 transform -translate-y-1/2 w-4 h-4 bg-red-600 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity border-2 border-white"
                style={{
                  left: `calc(${song.duration > 0 ? (currentTime / song.duration) * 100 : 0}% - 8px)`
                }}
              />
            </div>
          ) : (
            // Barra normal para audio local
            <Slider
              value={[currentTime]}
              max={song.duration}
              step={1}
              onValueChange={(value) => onProgressChange(value[0])}
              className="w-full"
            />
          )}
          <div className="mt-2 flex justify-between text-sm text-white/60">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(song.duration)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-center gap-10 sm:gap-12 md:gap-16 px-8 sm:px-12 md:px-16 py-4 pb-12 z-10">
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 sm:h-14 sm:w-14 text-white hover:bg-white/10"
            onClick={onToggleRepeat}
          >
            {repeatMode === 'off' && (
              <svg className="h-6 w-6 sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 2l4 4-4 4" />
                <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                <path d="M7 22l-4-4 4-4" />
              </svg>
            )}
            {repeatMode === 'all' && (
              <svg className="h-6 w-6 sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 2l4 4-4 4" />
                <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                <path d="M7 22l-4-4 4-4" />
                <circle cx="9" cy="9" r="1" fill="currentColor" />
              </svg>
            )}
            {repeatMode === 'one' && (
              <svg className="h-6 w-6 sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 2l4 4-4 4" />
                <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                <path d="M7 22l-4-4 4-4" />
                <circle cx="9" cy="9" r="1" fill="currentColor" />
                <text x="9" y="14" textAnchor="middle" fontSize="8" fill="currentColor" fontWeight="bold">1</text>
              </svg>
            )}
            {repeatMode === 'shuffle' && (
              <svg className="h-6 w-6 sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12l5 5 5-5" />
                <path d="M22 12l-5-5-5 5" />
                <path d="M12 2v10" />
                <path d="M12 22V12" />
                <circle cx="7" cy="7" r="1" fill="currentColor" />
                <circle cx="17" cy="17" r="1" fill="currentColor" />
              </svg>
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-to-br from-white/20 to-white/5 text-white hover:from-white/30 hover:to-white/10 shadow-2xl backdrop-blur-sm border border-white/20 transition-all duration-300 hover:scale-105 hover:shadow-white/25"
            onClick={onPrevious}
          >
            <svg className="h-8 w-8 sm:h-10 sm:w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="19 20 9 12 19 4 19 20" fill="currentColor" />
              <line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-gradient-to-br from-white/30 to-white/10 text-white hover:from-white/40 hover:to-white/20 shadow-2xl backdrop-blur-sm border-2 border-white/30 transition-all duration-300 hover:scale-110 hover:shadow-white/30 animate-pulse"
            onClick={onPlayPause}
          >
            {isPlaying ? (
              <svg className="h-12 w-12 sm:h-14 sm:w-14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="2" />
                <rect x="14" y="4" width="4" height="16" rx="2" />
              </svg>
            ) : (
              <svg className="h-12 w-12 sm:h-14 sm:w-14 ml-1" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-to-br from-white/20 to-white/5 text-white hover:from-white/30 hover:to-white/10 shadow-2xl backdrop-blur-sm border border-white/20 transition-all duration-300 hover:scale-105 hover:shadow-white/25"
            onClick={onNext}
          >
            <svg className="h-8 w-8 sm:h-10 sm:w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="5 4 15 12 5 20 5 4" fill="currentColor" />
              <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className={`h-12 w-12 sm:h-14 sm:w-14 text-white hover:bg-white/10 transition-all duration-300 hover:scale-105 ${isFavorite ? 'text-red-500' : ''}`}
            onClick={onToggleFavorite}
          >
            <svg
              className="h-6 w-6 sm:h-7 sm:w-7"
              viewBox="0 0 24 24"
              fill={isFavorite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </Button>
        </div>

        {/* Song Info */}
        <div className="flex flex-col px-4 sm:px-6 md:px-8 pb-6 text-left z-10">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">{song.title}</h2>
          <div className="mt-3 flex items-center gap-3">
            <p className="text-sm sm:text-base text-white/70">{song.artist}</p>
            <span className="rounded-full bg-white/15 px-4 py-1.5 text-sm text-white/90 backdrop-blur-sm">
              {song.type === "youtube" ? "YouTube" : "Efectos de sonido"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
