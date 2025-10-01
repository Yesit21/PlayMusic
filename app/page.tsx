"use client"

import { useState, useRef, useEffect } from "react"
import { Library } from "@/components/library"
import { PlayerScreen } from "@/components/player-screen"
import { DoublyLinkedList, SongNode } from "@/lib/doubly-linked-list"
import { YouTubePlayer } from "@/components/youtube-player"

export type Song = {
  id: number
  title: string
  artist: string
  duration: number
  albumArt: string
  album?: string
  audioUrl?: string
  type?: "local" | "youtube"
  videoId?: string
}

const initialSongs: Song[] = [
  {
    id: 1,
    title: "Sin canciones",
    artist: "Agrega música desde YouTube o archivos locales",
    duration: 0,
    albumArt: "/placeholder.svg",
    type: "local",
  },
]

export default function MusicPlayer() {
  const [currentView, setCurrentView] = useState<"library" | "player">("library")
  const songListRef = useRef<DoublyLinkedList>(new DoublyLinkedList())
  const [songList, setSongList] = useState<Song[]>(initialSongs)
  const [currentSong, setCurrentSong] = useState<Song>(initialSongs[0])
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [seekToTime, setSeekToTime] = useState<number | undefined>(undefined)
  const [favorites, setFavorites] = useState<number[]>([])
  const [isAudioReady, setIsAudioReady] = useState(false)
  const [repeatMode, setRepeatMode] = useState<'off' | 'one' | 'all' | 'shuffle'>('off')
  const [activeFolder, setActiveFolder] = useState<string | null>(null)
  const [playQueue, setPlayQueue] = useState<Song[]>([])

  useEffect(() => {
    const savedSongs = localStorage.getItem("musicPlayerSongs")
    const savedFavorites = localStorage.getItem("musicPlayerFavorites")

    if (savedSongs) {
      try {
        const parsed = JSON.parse(savedSongs)
        songListRef.current.fromArray(parsed)
        setSongList(parsed)
        if (parsed.length > 0) {
          setCurrentSong(parsed[0])
        }
      } catch (error) {
        console.error("Error cargando canciones:", error)
        songListRef.current.fromArray(initialSongs)
      }
    } else {
      songListRef.current.fromArray(initialSongs)
    }

    if (savedFavorites) {
      try {
        setFavorites(JSON.parse(savedFavorites))
      } catch (error) {
        console.error("Error cargando favoritos:", error)
      }
    }
  }, [])

  useEffect(() => {
    if (songList.length > 0) {
      localStorage.setItem("musicPlayerSongs", JSON.stringify(songList))
    }
  }, [songList])

  useEffect(() => {
    localStorage.setItem("musicPlayerFavorites", JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    if (!audioRef.current) return

    if (currentSong.type === "local" && currentSong.audioUrl && isAudioReady) {
      if (isPlaying) {
        audioRef.current.play().catch((error) => {
          console.error("Error reproduciendo audio:", error)
          setIsPlaying(false)
        })
      } else {
        audioRef.current.pause()
      }
    }
  }, [isPlaying, currentSong, isAudioReady])

  useEffect(() => {
    if (!audioRef.current) return

    if (currentSong.type === "local" && currentSong.audioUrl) {
      setIsAudioReady(false)
      audioRef.current.src = currentSong.audioUrl
      audioRef.current.load()

      const handleLoadedMetadata = () => {
        if (audioRef.current) {
          const realDuration = Math.floor(audioRef.current.duration)
          if (realDuration && realDuration !== currentSong.duration) {
            setCurrentSong((prev) => ({ ...prev, duration: realDuration }))
          }
        }
      }

      const handleCanPlay = () => {
        setIsAudioReady(true)
        if (isPlaying && audioRef.current) {
          audioRef.current.play().catch((error) => {
            console.error("Error reproduciendo audio:", error)
            setIsPlaying(false)
          })
        }
      }

      audioRef.current.addEventListener("loadedmetadata", handleLoadedMetadata)
      audioRef.current.addEventListener("canplay", handleCanPlay)

      return () => {
        audioRef.current?.removeEventListener("loadedmetadata", handleLoadedMetadata)
        audioRef.current?.removeEventListener("canplay", handleCanPlay)
      }
    } else {
      audioRef.current.src = ""
      setCurrentTime(0)
      setIsAudioReady(false)
    }
  }, [currentSong.id])

  useEffect(() => {
    if (!audioRef.current) return

    const handleTimeUpdate = () => {
      if (audioRef.current && currentSong.type === "local") {
        setCurrentTime(Math.floor(audioRef.current.currentTime))
      }
    }

    const handleEnded = () => {
      handleNextSong()
    }

    audioRef.current.addEventListener("timeupdate", handleTimeUpdate)
    audioRef.current.addEventListener("ended", handleEnded)

    return () => {
      audioRef.current?.removeEventListener("timeupdate", handleTimeUpdate)
      audioRef.current?.removeEventListener("ended", handleEnded)
    }
  }, [currentSong])

  useEffect(() => {
    setCurrentTime(0)
  }, [currentSong.id])

  const handleSongSelect = (song: Song) => {
    setCurrentSong(song)
    setCurrentView("player")
    setIsPlaying(true)
    setCurrentTime(0)
    // Limpiar la cola de reproducción cuando se selecciona una canción directamente
    setPlayQueue([])
    // Reiniciar seek para YouTube
    setSeekToTime(0)
    setTimeout(() => setSeekToTime(undefined), 100)
  }

  const handleBackToLibrary = () => {
    setCurrentView("library")
  }

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  const handleProgressChange = (value: number) => {
    setCurrentTime(value)
    if (currentSong.type === "local" && audioRef.current) {
      audioRef.current.currentTime = value
    } else if (currentSong.type === "youtube") {
      setSeekToTime(value)
      setTimeout(() => setSeekToTime(undefined), 100)
    }
  }

  const handleNextSong = () => {
    // Primero verificar si hay canciones en la cola de reproducción
    if (playQueue.length > 0) {
      // Reproducir la primera canción de la cola
      const nextSong = playQueue[0]
      setPlayQueue(prev => prev.slice(1)) // Remover la canción de la cola
      setCurrentSong(nextSong)
      setCurrentTime(0)
      // Reiniciar seek para YouTube
      setSeekToTime(0)
      setTimeout(() => setSeekToTime(undefined), 100)
      return
    }

    // Si no hay cola, continuar con la lógica normal
    // Cargar datos de carpetas desde localStorage
    const savedFolderSongs = localStorage.getItem("musicPlayerFolderSongs")
    let folderSongs: {[folderName: string]: number[]} = {}
    if (savedFolderSongs) {
      try {
        folderSongs = JSON.parse(savedFolderSongs)
      } catch (error) {
        console.error("Error cargando canciones de carpetas:", error)
      }
    }

    let availableSongs = songList

    // Si estamos en modo carpeta, filtrar solo las canciones de esa carpeta
    if (activeFolder && folderSongs[activeFolder]) {
      const folderSongIds = folderSongs[activeFolder]
      availableSongs = songList.filter(song => folderSongIds.includes(song.id))
    }

    if (repeatMode === 'one') {
      // Repetir la misma canción
      setCurrentTime(0)
      // Reiniciar reproducción para audio local
      if (audioRef.current && currentSong.type === "local") {
        audioRef.current.currentTime = 0
        if (isPlaying) {
          audioRef.current.play().catch((error) => {
            console.error("Error reproduciendo audio:", error)
            setIsPlaying(false)
          })
        }
      }
      // Para YouTube, enviar seekTo=0 para reiniciar
      if (currentSong.type === "youtube") {
        setSeekToTime(0)
        setTimeout(() => setSeekToTime(undefined), 100)
      }
      return
    }

    if (repeatMode === 'shuffle') {
      // Reproducción aleatoria dentro de las canciones disponibles
      const filteredSongs = availableSongs.filter(song => song.id !== currentSong.id)
      if (filteredSongs.length > 0) {
        const randomSong = filteredSongs[Math.floor(Math.random() * filteredSongs.length)]
        setCurrentSong(randomSong)
        setCurrentTime(0)
        // Reiniciar seek para YouTube
        setSeekToTime(0)
        setTimeout(() => setSeekToTime(undefined), 100)
      }
      return
    }

    // Modo normal o 'all' - siguiente canción dentro de las disponibles
    const currentIndex = availableSongs.findIndex(song => song.id === currentSong.id)
    if (currentIndex !== -1 && currentIndex < availableSongs.length - 1) {
      // Hay siguiente canción en la lista filtrada
      const nextSong = availableSongs[currentIndex + 1]
      setCurrentSong(nextSong)
      setCurrentTime(0)
      // Reiniciar seek para YouTube
      setSeekToTime(0)
      setTimeout(() => setSeekToTime(undefined), 100)
    } else {
      // Llegamos al final, volver al inicio si hay más de una canción
      if (availableSongs.length > 1) {
        const firstSong = availableSongs[0]
        setCurrentSong(firstSong)
        setCurrentTime(0)
        // Reiniciar seek para YouTube
        setSeekToTime(0)
        setTimeout(() => setSeekToTime(undefined), 100)
      } else {
        // Si solo hay una canción, detener reproducción
        setIsPlaying(false)
        setCurrentTime(0)
      }
    }
  }

  const handlePreviousSong = () => {
    // Cargar datos de carpetas desde localStorage
    const savedFolderSongs = localStorage.getItem("musicPlayerFolderSongs")
    let folderSongs: {[folderName: string]: number[]} = {}
    if (savedFolderSongs) {
      try {
        folderSongs = JSON.parse(savedFolderSongs)
      } catch (error) {
        console.error("Error cargando canciones de carpetas:", error)
      }
    }

    let availableSongs = songList

    // Si estamos en modo carpeta, filtrar solo las canciones de esa carpeta
    if (activeFolder && folderSongs[activeFolder]) {
      const folderSongIds = folderSongs[activeFolder]
      availableSongs = songList.filter(song => folderSongIds.includes(song.id))
    }

    // Canción anterior dentro de las disponibles
    const currentIndex = availableSongs.findIndex(song => song.id === currentSong.id)
    if (currentIndex > 0) {
      // Hay canción anterior en la lista filtrada
      const prevSong = availableSongs[currentIndex - 1]
      setCurrentSong(prevSong)
      setCurrentTime(0)
      // Reiniciar seek para YouTube
      setSeekToTime(0)
      setTimeout(() => setSeekToTime(undefined), 100)
    } else if (availableSongs.length > 1) {
      // Si estamos al inicio, ir al final
      const lastSong = availableSongs[availableSongs.length - 1]
      setCurrentSong(lastSong)
      setCurrentTime(0)
      // Reiniciar seek para YouTube
      setSeekToTime(0)
      setTimeout(() => setSeekToTime(undefined), 100)
    }
  }

  const handleDeleteSong = (songId: number) => {
    songListRef.current.remove(songId)
    const updatedSongs = songListRef.current.toArray().map((node) => ({
      id: node.id,
      title: node.title,
      artist: node.artist,
      duration: node.duration,
      albumArt: node.albumArt,
      audioUrl: node.audioUrl,
      type: node.type,
      videoId: node.videoId,
    }))
    setSongList(updatedSongs)

    // Remover también de la cola de reproducción si está ahí
    setPlayQueue(prev => prev.filter(song => song.id !== songId))

    if (currentSong.id === songId) {
      if (updatedSongs.length > 0) {
        // Si hay más canciones, cambiar a la primera y detener reproducción
        setCurrentSong(updatedSongs[0])
        setCurrentTime(0)
        setIsPlaying(false) // Detener reproducción
        // Reiniciar seek para YouTube
        setSeekToTime(0)
        setTimeout(() => setSeekToTime(undefined), 100)
      } else {
        // Si no hay más canciones, detener todo
        setIsPlaying(false)
        setCurrentTime(0)
      }
    }
  }

  const handleAddSong = (song: Song) => {
    // Si solo hay la canción placeholder, reemplazarla
    if (songList.length === 1 && songList[0].id === 1) {
      const newSong = {
        ...song,
        id: 2 // Usar ID 2 para evitar conflictos
      }
      songListRef.current = new DoublyLinkedList()
      const newNode = new SongNode(
        newSong.id,
        newSong.title,
        newSong.artist,
        newSong.duration,
        newSong.albumArt,
        newSong.audioUrl,
        newSong.type || "local",
        newSong.videoId,
      )
      songListRef.current.append(newNode)
      setSongList([newSong])
      setCurrentSong(newSong)
      setCurrentTime(0)
      setSeekToTime(0)
      setTimeout(() => setSeekToTime(undefined), 100)
    } else {
      // Agregar normalmente
      const newNode = new SongNode(
        song.id,
        song.title,
        song.artist,
        song.duration,
        song.albumArt,
        song.audioUrl,
        song.type || "local",
        song.videoId,
      )
      songListRef.current.append(newNode)
      const updatedSongs = songListRef.current.toArray().map((node) => ({
        id: node.id,
        title: node.title,
        artist: node.artist,
        duration: node.duration,
        albumArt: node.albumArt,
        audioUrl: node.audioUrl,
        type: node.type,
        videoId: node.videoId,
      }))
      setSongList(updatedSongs)
    }
  }

  const handlePlayNext = (song: Song) => {
    const currentIndex = songList.findIndex((s) => s.id === currentSong.id)
    if (currentIndex === -1) return

    songListRef.current.remove(song.id)

    const newNode = new SongNode(
      song.id,
      song.title,
      song.artist,
      song.duration,
      song.albumArt,
      song.audioUrl,
      song.type || "local",
      song.videoId,
    )

    songListRef.current.insertAt(currentIndex + 1, newNode)

    const updatedSongs = songListRef.current.toArray().map((node) => ({
      id: node.id,
      title: node.title,
      artist: node.artist,
      duration: node.duration,
      albumArt: node.albumArt,
      audioUrl: node.audioUrl,
      type: node.type,
      videoId: node.videoId,
    }))
    setSongList(updatedSongs)
  }

  const handleAddToQueue = (song: Song) => {
    // Verificar si la canción ya está en la cola
    const existingInQueue = playQueue.find((s) => s.id === song.id)
    if (existingInQueue) {
      // Si ya está en cola, no hacer nada
      return
    }

    // Agregar la canción al final de la cola de reproducción
    setPlayQueue(prev => [...prev, song])
  }

  const handleToggleFavorite = (songId: number) => {
    setFavorites((prev) => {
      if (prev.includes(songId)) {
        return prev.filter((id) => id !== songId)
      } else {
        return [...prev, songId]
      }
    })
  }

  const handleYouTubeTimeUpdate = (time: number) => {
    setCurrentTime(time)
  }

  const handleYouTubeReady = (duration: number) => {
    if (duration && duration > 0) {
      const roundedDuration = Math.floor(duration)
      setCurrentSong((prev) => ({ ...prev, duration: roundedDuration }))

      // Actualizar también en la lista de canciones para persistencia
      setSongList(prevSongs =>
        prevSongs.map(song =>
          song.id === currentSong.id
            ? { ...song, duration: roundedDuration }
            : song
        )
      )
    }
  }

  const toggleRepeatMode = () => {
    setRepeatMode(current => {
      switch (current) {
        case 'off': return 'all'
        case 'all': return 'one'
        case 'one': return 'shuffle'
        case 'shuffle': return 'off'
        default: return 'off'
      }
    })
  }

  const handleActiveFolderChange = (folder: string | null) => {
    setActiveFolder(folder)
  }

  return (
    <main className="min-h-screen h-screen w-full overflow-hidden bg-black">
      <audio ref={audioRef} className="hidden" />

      {currentSong.type === "youtube" && currentSong.videoId && currentSong.id !== 1 && (
        <YouTubePlayer
          videoId={currentSong.videoId}
          isPlaying={isPlaying}
          onTimeUpdate={handleYouTubeTimeUpdate}
          onEnded={handleNextSong}
          onReady={handleYouTubeReady}
          seekTo={seekToTime}
        />
      )}

      {currentView === "library" ? (
        <Library
          songs={songList}
          currentSong={currentSong}
          isPlaying={isPlaying}
          onSongSelect={handleSongSelect}
          onPlayPause={togglePlayPause}
          onDeleteSong={handleDeleteSong}
          onAddSong={handleAddSong}
          onPlayNext={handlePlayNext}
          onAddToQueue={handleAddToQueue}
          onToggleFavorite={handleToggleFavorite}
          favorites={favorites}
          activeFolder={activeFolder}
          onActiveFolderChange={handleActiveFolderChange}
        />
      ) : currentSong.id !== 1 ? (
        <PlayerScreen
          song={currentSong}
          isPlaying={isPlaying}
          currentTime={currentTime}
          onPlayPause={togglePlayPause}
          onProgressChange={handleProgressChange}
          onNext={handleNextSong}
          onPrevious={handlePreviousSong}
          onBack={handleBackToLibrary}
          repeatMode={repeatMode}
          onToggleRepeat={toggleRepeatMode}
          isFavorite={favorites.includes(currentSong.id)}
          onToggleFavorite={() => handleToggleFavorite(currentSong.id)}
        />
      ) : (
        <div className="flex items-center justify-center h-screen bg-gradient-to-b from-[#8B5A5A] via-[#6B4444] to-[#4A3333]">
          <div className="text-center text-white">
            <h2 className="text-2xl font-semibold mb-4">Sin canciones seleccionadas</h2>
            <p className="text-white/70">Ve a la biblioteca para agregar música</p>
          </div>
        </div>
      )}
    </main>
  )
}
