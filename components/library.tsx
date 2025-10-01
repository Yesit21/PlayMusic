"use client"

import React, { useEffect, useMemo } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Song } from "@/app/page"
import { useState, useRef } from "react"

type LibraryProps = {
  songs: Song[]
  currentSong: Song
  isPlaying: boolean
  onSongSelect: (song: Song) => void
  onPlayPause: () => void
  onDeleteSong: (songId: number) => void
  onAddSong: (song: Song) => void
  onPlayNext?: (song: Song) => void
  onAddToQueue?: (song: Song) => void
  onToggleFavorite?: (songId: number) => void
  favorites?: number[]
  activeFolder?: string | null
  onActiveFolderChange?: (folder: string | null) => void
}

type YouTubeSearchResult = {
  id: string
  title: string
  artist: string
  thumbnail: string
}

export function Library({
  songs,
  currentSong,
  isPlaying,
  onSongSelect,
  onPlayPause,
  onDeleteSong,
  onAddSong,
  onPlayNext,
  onAddToQueue,
  onToggleFavorite,
  favorites = [],
  activeFolder = null,
  onActiveFolderChange,
}: LibraryProps) {
  const tabs = ["Canciones", "Artistas", "Álbumes", "Carpetas", "Favoritos"]
  const [activeTab, setActiveTab] = useState(0)
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<YouTubeSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [localSearchQuery, setLocalSearchQuery] = useState("")
  const [localSearchResults, setLocalSearchResults] = useState<Song[]>([])
  const [isLocalSearch, setIsLocalSearch] = useState(false)
  const [showLocalSearch, setShowLocalSearch] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [folders, setFolders] = useState<string[]>([])
  const [folderSongs, setFolderSongs] = useState<{[folderName: string]: number[]}>({})
  const [showCreateFolder, setShowCreateFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [showAddToFolder, setShowAddToFolder] = useState(false)
  const [songToAdd, setSongToAdd] = useState<Song | null>(null)
  const [folderToAddTo, setFolderToAddTo] = useState<string>("")
  const [favoritesSortBy, setFavoritesSortBy] = useState<'title' | 'artist'>('title')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const searchResultsRef = useRef<HTMLDivElement>(null)

  const handleLocalSearch = () => {
    if (!localSearchQuery.trim()) {
      setLocalSearchResults([])
      setIsLocalSearch(false)
      return
    }

    const query = localSearchQuery.toLowerCase()
    const results = songs.filter(song =>
      song.title.toLowerCase().includes(query) ||
      song.artist.toLowerCase().includes(query)
    ).filter(song => song.id !== 1) // Excluir placeholder

    setLocalSearchResults(results)
    setIsLocalSearch(true)
    setShowSearchResults(false)
    setLocalSearchQuery("") // Limpiar después de buscar
  }

  const handleYouTubeSearch = async () => {
    if (!searchQuery.trim()) return

    setIsSearching(true)
    setShowSearchResults(true)
    setIsLocalSearch(false)

    try {
      const response = await fetch(`/api/youtube/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()

      if (data.results) {
        setSearchResults(data.results)
      } else {
        setSearchResults([])
      }
    } catch (error) {
      console.error("Error buscando en YouTube:", error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  const handleAddFromYouTube = async (result: YouTubeSearchResult) => {
    try {
      const newSong: Song = {
        id: Date.now(),
        title: result.title,
        artist: result.artist,
        duration: 180,
        albumArt: result.thumbnail,
        type: "youtube",
        videoId: result.id,
      }

      onAddSong(newSong)
      // No ocultar la lista automáticamente
    } catch (error) {
      console.error("Error agregando canción:", error)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    setIsUploading(true)
    let uploadedCount = 0
    let errors: string[] = []

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]

        if (!file.type.startsWith("audio/")) {
          errors.push(`"${file.name}" no es un archivo de audio`)
          continue
        }

        try {
          const audioUrl = URL.createObjectURL(file)
          const audio = new Audio(audioUrl)

          await new Promise((resolve, reject) => {
            audio.addEventListener("loadedmetadata", resolve)
            audio.addEventListener("error", reject)
          })

          const duration = Math.floor(audio.duration)

          const newSong: Song = {
            id: Date.now() + i, // Asegurar IDs únicos
            title: file.name.replace(/\.[^/.]+$/, ""),
            artist: "Artista local",
            duration: duration || 180,
            albumArt: "/gradient-music-album-purple-blue.jpg",
            audioUrl: audioUrl,
            type: "local",
          }

          onAddSong(newSong)
          uploadedCount++

          // Si estamos dentro de una carpeta, agregar automáticamente la canción a esa carpeta (sin duplicados)
          if (activeFolder) {
            console.log("Agregando canción automáticamente a carpeta activa:", activeFolder)
            setFolderSongs(prev => {
              const currentSongs = prev[activeFolder] || []
              console.log("Canciones actuales en carpeta antes de agregar:", currentSongs)
              // Solo agregar si no está ya en la carpeta
              if (!currentSongs.includes(newSong.id)) {
                const newSongs = [...currentSongs, newSong.id]
                console.log("Nuevas canciones en carpeta:", newSongs)
                const newFolderSongs = {
                  ...prev,
                  [activeFolder]: newSongs
                }
                // Guardar inmediatamente en localStorage
                localStorage.setItem("musicPlayerFolderSongs", JSON.stringify(newFolderSongs))
                console.log("Guardado inmediato en localStorage para subida automática")
                return newFolderSongs
              } else {
                console.log("Canción ya existe en carpeta, no se agrega")
                return prev
              }
            })
          }
        } catch (fileError) {
          console.error(`Error procesando ${file.name}:`, fileError)
          errors.push(`Error procesando "${file.name}"`)
        }
      }

      // Mostrar resultado
      if (uploadedCount > 0) {
        let message = `Se ${uploadedCount === 1 ? 'agregó' : 'agregaron'} ${uploadedCount} canción${uploadedCount === 1 ? '' : 'es'} exitosamente`
        if (activeFolder) {
          message += ` a la carpeta "${activeFolder}"`
        }
        if (errors.length > 0) {
          message += `. ${errors.length} archivo${errors.length === 1 ? '' : 's'} ignorado${errors.length === 1 ? '' : 's'}: ${errors.join(', ')}`
        }
        alert(message)
      } else if (errors.length > 0) {
        alert(`No se pudieron procesar los archivos: ${errors.join(', ')}`)
      } else {
        alert("No se encontraron archivos de audio válidos")
      }
    } catch (error) {
      console.error("Error procesando archivos:", error)
      alert("Error al procesar los archivos de audio")
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const getFilteredSongs = () => {
    // Si hay búsqueda local activa, mostrar resultados de búsqueda
    if (isLocalSearch && localSearchResults.length > 0) {
      return localSearchResults
    }

    if (activeTab === 4) {
      // Favoritos
      const favoriteSongs = songs.filter((song) => favorites.includes(song.id))
      return favoriteSongs.sort((a, b) => {
        if (favoritesSortBy === 'title') {
          return a.title.localeCompare(b.title)
        } else {
          return a.artist.localeCompare(b.artist)
        }
      })
    }
    if (activeTab === 1) {
      // Artistas - organizar por artista alfabéticamente
      const artistGroups: { [key: string]: { local: Song[], youtube: Song[] } } = {}

      // Filtrar canciones reales (excluir placeholder)
      const realSongs = songs.filter(song => song.id !== 1)

      // Agrupar por artista
      realSongs.forEach(song => {
        if (!artistGroups[song.artist]) {
          artistGroups[song.artist] = { local: [], youtube: [] }
        }
        if (song.type === 'youtube') {
          artistGroups[song.artist].youtube.push(song)
        } else {
          artistGroups[song.artist].local.push(song)
        }
      })

      // Ordenar artistas alfabéticamente y canciones dentro de cada artista
      const sortedArtists = Object.keys(artistGroups).sort()

      const result: Song[] = []
      sortedArtists.forEach(artist => {
        // Agregar canciones locales ordenadas alfabéticamente
        const sortedLocal = artistGroups[artist].local.sort((a, b) => a.title.localeCompare(b.title))
        result.push(...sortedLocal)

        // Agregar canciones de YouTube ordenadas alfabéticamente
        const sortedYouTube = artistGroups[artist].youtube.sort((a, b) => a.title.localeCompare(b.title))
        result.push(...sortedYouTube)
      })

      return result
    }
    if (activeTab === 2) {
      // Álbumes - todas las canciones del mismo artista van a un solo álbum conceptual
      const artistGroups: { [key: string]: { songs: Song[], cover: string, artist: string } } = {}

      // Filtrar canciones reales (excluir placeholder)
      const realSongs = songs.filter(song => song.id !== 1)

      // Agrupar por artista (cada artista = un álbum conceptual)
      realSongs.forEach(song => {
        const artistKey = song.artist
        if (!artistGroups[artistKey]) {
          artistGroups[artistKey] = {
            songs: [],
            cover: song.albumArt,
            artist: song.artist
          }
        }
        artistGroups[artistKey].songs.push(song)
      })

      // Ordenar artistas alfabéticamente
      const sortedArtists = Object.keys(artistGroups).sort()

      const result: Song[] = []
      sortedArtists.forEach(artistKey => {
        // Agregar canciones del artista ordenadas alfabéticamente
        const sortedSongs = artistGroups[artistKey].songs.sort((a, b) => a.title.localeCompare(b.title))
        result.push(...sortedSongs)
      })

      return result
    }
    // Otras pestañas muestran todas las canciones
    return songs.filter(song => song.id !== 1)
  }

  const filteredSongs = useMemo(() => {
    return getFilteredSongs()
  }, [songs, favorites, activeTab, favoritesSortBy, folders, folderSongs, activeFolder, localSearchResults, isLocalSearch, showLocalSearch])

  // Cargar carpetas y canciones de carpetas desde localStorage
  useEffect(() => {
    console.log("Cargando carpetas desde localStorage...")
    const savedFolders = localStorage.getItem("musicPlayerFolders")
    const savedFolderSongs = localStorage.getItem("musicPlayerFolderSongs")

    console.log("Carpetas guardadas:", savedFolders)
    console.log("Canciones de carpetas guardadas:", savedFolderSongs)

    if (savedFolders) {
      try {
        const parsedFolders = JSON.parse(savedFolders)
        console.log("Carpetas parseadas:", parsedFolders)
        // Solo actualizar si hay carpetas guardadas
        if (Array.isArray(parsedFolders) && parsedFolders.length > 0) {
          setFolders(parsedFolders)
        }
      } catch (error) {
        console.error("Error cargando carpetas:", error)
      }
    }

    if (savedFolderSongs) {
      try {
        const parsedFolderSongs = JSON.parse(savedFolderSongs)
        console.log("Canciones de carpetas parseadas:", parsedFolderSongs)
        // Solo actualizar si hay canciones de carpetas guardadas
        if (parsedFolderSongs && typeof parsedFolderSongs === 'object') {
          setFolderSongs(parsedFolderSongs)
        }
      } catch (error) {
        console.error("Error cargando canciones de carpetas:", error)
      }
    }
  }, [])

  // Guardar carpetas en localStorage
  useEffect(() => {
    console.log("Guardando carpetas en localStorage:", folders)
    // Solo guardar si hay carpetas para evitar sobrescribir con array vacío accidentalmente
    if (folders.length > 0 || localStorage.getItem("musicPlayerFolders")) {
      localStorage.setItem("musicPlayerFolders", JSON.stringify(folders))
    }
  }, [folders])

  // Nota: folderSongs se guarda inmediatamente en cada función que lo modifica
  // para evitar pérdidas cuando el componente se desmonta al cambiar de vista

  // Ocultar resultados de búsqueda al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchResultsRef.current && !searchResultsRef.current.contains(event.target as Node)) {
        setShowSearchResults(false)
        setSearchQuery("")
        setSearchResults([])
        setLocalSearchResults([])
        setIsLocalSearch(false)
      }
    }

    if (showSearchResults || isLocalSearch) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showSearchResults, isLocalSearch])

  // Cerrar modal de búsqueda local con Escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showLocalSearch) {
        setShowLocalSearch(false)
        setLocalSearchQuery("")
      }
    }

    if (showLocalSearch) {
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [showLocalSearch])

  const clearSearch = () => {
    setSearchQuery("")
    setSearchResults([])
    setLocalSearchResults([])
    setLocalSearchQuery("")
    setShowSearchResults(false)
    setIsLocalSearch(false)
  }

  const handleCreateFolder = () => {
    if (newFolderName.trim() && !folders.includes(newFolderName.trim())) {
      console.log("Creando carpeta:", newFolderName.trim())
      const folderName = newFolderName.trim()
      setFolders(prev => {
        const newFolders = [...prev, folderName]
        // Guardar inmediatamente en localStorage
        localStorage.setItem("musicPlayerFolders", JSON.stringify(newFolders))
        console.log("Guardado inmediato al crear carpeta")
        return newFolders
      })
      setFolderSongs(prev => {
        const newFolderSongs = { ...prev, [folderName]: [] }
        // Guardar inmediatamente en localStorage
        localStorage.setItem("musicPlayerFolderSongs", JSON.stringify(newFolderSongs))
        console.log("Guardado inmediato de folderSongs al crear carpeta")
        return newFolderSongs
      })
      setNewFolderName("")
      setShowCreateFolder(false)
    }
  }

  const handleDeleteFolder = (folderName: string) => {
    const confirmed = window.confirm(`¿Estás seguro de que quieres eliminar la carpeta "${folderName}"? Esta acción no se puede deshacer.`)
    if (confirmed) {
      console.log("Eliminando carpeta:", folderName)
      setFolders(prev => prev.filter(f => f !== folderName))
      setFolderSongs(prev => {
        const newFolderSongs = { ...prev }
        delete newFolderSongs[folderName]
        console.log("Eliminando canciones de carpeta:", folderName)
        // Guardar inmediatamente en localStorage
        localStorage.setItem("musicPlayerFolderSongs", JSON.stringify(newFolderSongs))
        console.log("Guardado inmediato al eliminar carpeta")
        return newFolderSongs
      })
      // Si estamos en esta carpeta, salir del modo carpeta
      if (activeFolder === folderName && onActiveFolderChange) {
        console.log("Saliendo del modo carpeta porque se eliminó la carpeta activa")
        onActiveFolderChange(null)
      }
    }
  }


  const handleAddSongToFolder = (songId: number, folderName: string) => {
    console.log("Agregando canción", songId, "a carpeta", folderName)
    setFolderSongs(prev => {
      const currentSongs = prev[folderName] || []
      console.log("Canciones actuales en carpeta:", currentSongs)
      // Evitar duplicados - verificar que la canción existe y no está ya en la carpeta
      if (!currentSongs.includes(songId)) {
        const newSongs = [...currentSongs, songId]
        console.log("Nuevas canciones en carpeta:", newSongs)
        const newFolderSongs = {
          ...prev,
          [folderName]: newSongs
        }
        // Guardar inmediatamente en localStorage
        localStorage.setItem("musicPlayerFolderSongs", JSON.stringify(newFolderSongs))
        console.log("Guardado inmediato en localStorage")
        return newFolderSongs
      } else {
        console.log("Canción ya existe en carpeta, no se agrega")
        return prev
      }
    })
  }

  const handleRemoveSongFromFolder = (songId: number, folderName: string) => {
    setFolderSongs(prev => {
      const newFolderSongs = {
        ...prev,
        [folderName]: (prev[folderName] || []).filter(id => id !== songId)
      }
      // Guardar inmediatamente en localStorage
      localStorage.setItem("musicPlayerFolderSongs", JSON.stringify(newFolderSongs))
      console.log("Guardado inmediato al quitar canción de carpeta")
      return newFolderSongs
    })
  }

  const handleFolderClick = (folderName: string) => {
    if (onActiveFolderChange) {
      onActiveFolderChange(activeFolder === folderName ? null : folderName)
    }
  }

  const handleSortToggle = () => {
    setFavoritesSortBy(prev => prev === 'title' ? 'artist' : 'title')
  }

  return (
    <div className="flex h-full flex-col bg-black">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-white">
            {isLocalSearch ? `Resultados de búsqueda (${localSearchResults.length})` :
             activeTab === 0 ? 'Todas las canciones' :
             activeTab === 1 ? 'Artistas' :
             activeTab === 2 ? 'Álbumes' :
             activeTab === 3 ? (activeFolder ? `Carpeta: ${activeFolder}` : 'Carpetas') :
             activeTab === 4 ? 'Favoritos' : 'Biblioteca'}
          </h1>
          {isLocalSearch && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSearch}
              className="text-white/60 hover:text-white hover:bg-white/10"
              title="Cerrar búsqueda"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </Button>
          )}
        </div>
        <div className="flex items-center gap-4">
          {activeTab === 3 && (
            <Button
              variant="ghost"
              size="icon"
              className="h-12 w-12 rounded-full bg-red-600 text-white hover:bg-red-700 text-2xl"
              onClick={() => setShowCreateFolder(true)}
              title="Crear nueva carpeta"
            >
              <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </Button>
          )}
          <input ref={fileInputRef} type="file" accept="audio/*" multiple onChange={handleFileUpload} className="hidden" />
          <Button
            variant="ghost"
            size="icon"
            className="text-white/80 hover:bg-white/10"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            title="Subir canción desde tu dispositivo"
          >
            {isUploading ? (
              <svg
                className="h-5 w-5 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-white/80 hover:bg-white/10"
            onClick={() => setShowLocalSearch(true)}
            title="Buscar en biblioteca local"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-white/80 hover:bg-white/10"
            onClick={() => fileInputRef.current?.click()}
            title="Buscar y analizar canciones del dispositivo"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="1" />
              <circle cx="12" cy="5" r="1" />
              <circle cx="12" cy="19" r="1" />
            </svg>
          </Button>
        </div>
      </header>

      <div className="px-6 pb-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              type="text"
              placeholder="Buscar canciones en YouTube..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleYouTubeSearch()}
              className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pr-10"
            />
            <svg
              className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/50"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
          </div>
          <Button
            onClick={handleYouTubeSearch}
            disabled={isSearching || !searchQuery.trim()}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {isSearching ? "Buscando..." : "Buscar"}
          </Button>
        </div>

        {/* Resultados de búsqueda local */}
        {isLocalSearch && searchQuery.trim() && (
          <div className="mt-3 rounded-lg bg-white/5 border border-white/10 max-h-60 overflow-y-auto">
            {localSearchResults.length > 0 ? (
              <div className="p-2">
                <div className="px-3 py-2 text-sm text-white/80 border-b border-white/10">
                  Canciones encontradas ({localSearchResults.length})
                </div>
                {localSearchResults.map((song) => (
                  <div
                    key={song.id}
                    className="flex items-center justify-between p-3 rounded-md hover:bg-white/5 cursor-pointer"
                    onClick={() => {
                      onSongSelect(song)
                      setSearchQuery("")
                      setLocalSearchResults([])
                      setIsLocalSearch(false)
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <svg
                          className="h-4 w-4 text-red-500"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <line x1="12" y1="20" x2="12" y2="10" />
                          <line x1="18" y1="20" x2="18" y2="4" />
                          <line x1="6" y1="20" x2="6" y2="16" />
                        </svg>
                        <span className="text-xs text-white/60 uppercase tracking-wide">
                          {song.type === 'youtube' ? 'YT' : 'Local'}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{song.title}</p>
                        <p className="text-xs text-white/60">{song.artist}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-white/60">
                No se encontraron canciones con "{searchQuery}"
              </div>
            )}
          </div>
        )}

        {/* Resultados de búsqueda de YouTube */}
        {showSearchResults && (
          <div ref={searchResultsRef} className="mt-3 rounded-lg bg-white/5 border border-white/10 max-h-60 overflow-y-auto">
            {isSearching ? (
              <div className="p-4 text-center text-white/60">Buscando en YouTube...</div>
            ) : searchResults.length > 0 ? (
              <div className="p-2">
                <div className="px-3 py-2 text-sm text-white/80 border-b border-white/10">
                  Resultados de YouTube
                </div>
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    className="flex items-center justify-between p-3 rounded-md hover:bg-white/5 cursor-pointer"
                    onClick={() => handleAddFromYouTube(result)}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={result.thumbnail || "/placeholder.svg"}
                        alt={result.title}
                        className="h-10 w-10 rounded object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{result.title}</p>
                        <p className="text-xs text-white/60 truncate">{result.artist}</p>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" className="text-white/80 hover:bg-white/10 flex-shrink-0">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-white/60">No se encontraron resultados en YouTube</div>
            )}
          </div>
        )}

        {/* Modal para crear carpeta */}
        {showCreateFolder && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-zinc-900 border border-white/20 rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-white mb-4">Crear nueva carpeta</h3>
              <Input
                type="text"
                placeholder="Nombre de la carpeta"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50 mb-4"
                autoFocus
              />
              <div className="flex gap-3 justify-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowCreateFolder(false)
                    setNewFolderName("")
                  }}
                  className="text-white/80 hover:bg-white/10"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleCreateFolder}
                  disabled={!newFolderName.trim()}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Crear
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Modal para búsqueda local */}
        {showLocalSearch && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-zinc-900 border border-white/20 rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-white mb-4">Buscar en biblioteca local</h3>
              <Input
                type="text"
                placeholder="Nombre de canción o artista..."
                value={localSearchQuery}
                onChange={(e) => setLocalSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleLocalSearch()
                    setShowLocalSearch(false)
                  }
                  if (e.key === "Escape") {
                    setShowLocalSearch(false)
                    setLocalSearchQuery("")
                  }
                }}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50 mb-4"
                autoFocus
              />
              <div className="flex gap-3 justify-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowLocalSearch(false)
                    setLocalSearchQuery("")
                  }}
                  className="text-white/80 hover:bg-white/10"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={() => {
                    handleLocalSearch()
                    setShowLocalSearch(false)
                  }}
                  disabled={!localSearchQuery.trim()}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Buscar
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Modal para agregar canción a carpeta */}
        {showAddToFolder && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-zinc-900 border border-white/20 rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-white mb-4">
                {songToAdd ? 'Agregar a carpeta' : 'Seleccionar carpeta'}
              </h3>
              {songToAdd && (
                <p className="text-white/80 mb-4">"{songToAdd.title}" de {songToAdd.artist}</p>
              )}
              <div className="space-y-2 max-h-40 overflow-y-auto mb-4">
                {folders.length === 0 ? (
                  <p className="text-white/60 text-sm">No hay carpetas creadas</p>
                ) : (
                  folders.map(folderName => (
                    <button
                      key={folderName}
                      onClick={() => setFolderToAddTo(folderName)}
                      className={`w-full text-left p-3 rounded-md transition-colors ${
                        folderToAddTo === folderName
                          ? 'bg-red-600 text-white'
                          : 'bg-white/5 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
                          <path d="M8 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8V5z" />
                        </svg>
                        {folderName}
                        {activeFolder === folderName && (
                          <span className="text-xs bg-red-500/20 text-red-300 px-2 py-1 rounded-full ml-auto">
                            Actual
                          </span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
              <div className="flex gap-3 justify-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowAddToFolder(false)
                    setSongToAdd(null)
                    setFolderToAddTo("")
                  }}
                  className="text-white/80 hover:bg-white/10"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={() => {
                    if (songToAdd && folderToAddTo) {
                      handleAddSongToFolder(songToAdd.id, folderToAddTo)
                    }
                    setShowAddToFolder(false)
                    setSongToAdd(null)
                    setFolderToAddTo(activeFolder || "")
                  }}
                  disabled={!folderToAddTo}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {songToAdd ? 'Agregar' : 'Seleccionar'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-6 border-b border-white/10 px-6">
        {tabs.map((tab, index) => (
          <button
            key={tab}
            onClick={() => setActiveTab(index)}
            className={`pb-3 text-sm font-medium transition-colors ${
              index === activeTab ? "border-b-2 border-red-500 text-red-500" : "text-white/50 hover:text-white/80"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Play All Button - Solo mostrar en Canciones (0) y Favoritos (4), pero no durante búsqueda local */}
      {(activeTab === 0 || activeTab === 4) && !isLocalSearch && (
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full bg-red-600 text-white hover:bg-red-700"
              onClick={onPlayPause}
            >
              {isPlaying ? (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              )}
            </Button>
            <div>
              <p className="text-base font-medium text-white">Reproducir todo</p>
              <p className="text-sm text-white/60">({filteredSongs.length} {isLocalSearch ? 'resultados' : (activeTab === 0 ? 'canciones' : 'favoritos')})</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === 4 && !isLocalSearch ? (
              // Iconos para Favoritos: ⇅ + 3 líneas horizontales
              <>
                <Button variant="ghost" size="icon" className="text-white/80 hover:bg-white/10">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M7 6l5-5 5 5" />
                    <path d="M7 18l5 5 5-5" />
                  </svg>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white/80 hover:bg-white/10"
                  onClick={handleSortToggle}
                  title={`Ordenar por ${favoritesSortBy === 'title' ? 'artista' : 'canción'}`}
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                  </svg>
                </Button>
              </>
            ) : (
              // Iconos normales para Canciones: 3 líneas
              <>
                <Button variant="ghost" size="icon" className="text-white/80 hover:bg-white/10">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="20" x2="12" y2="10" />
                    <line x1="18" y1="20" x2="18" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="16" />
                  </svg>
                </Button>
                <Button variant="ghost" size="icon" className="text-white/80 hover:bg-white/10">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                  </svg>
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-6">
        {activeTab === 1 ? (
          // Vista de Artistas - agrupar por artista
          (() => {
            const artistGroups: { [key: string]: { local: Song[], youtube: Song[] } } = {}
            filteredSongs.forEach(song => {
              if (!artistGroups[song.artist]) {
                artistGroups[song.artist] = { local: [], youtube: [] }
              }
              if (song.type === 'youtube') {
                artistGroups[song.artist].youtube.push(song)
              } else {
                artistGroups[song.artist].local.push(song)
              }
            })

            const sortedArtists = Object.keys(artistGroups).sort()

            return sortedArtists.map(artist => (
              <div key={artist} className="mb-6">
                {/* Encabezado del artista */}
                <h3 className="text-lg font-semibold text-white mb-3 pb-2 border-b border-white/20">
                  {artist}
                </h3>

                {/* Canciones del artista */}
                <div>
                  {[
                    ...artistGroups[artist].local.sort((a, b) => a.title.localeCompare(b.title)),
                    ...artistGroups[artist].youtube.sort((a, b) => a.title.localeCompare(b.title))
                  ].map((song) => (
                    <div
                      key={song.id}
                      className="flex items-center justify-between border-b border-white/5 py-3 transition-colors hover:bg-white/5 cursor-pointer"
                      onClick={() => onSongSelect(song)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <svg
                            className="h-4 w-4 text-red-500"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <line x1="12" y1="20" x2="12" y2="10" />
                            <line x1="18" y1="20" x2="18" y2="4" />
                            <line x1="6" y1="20" x2="6" y2="16" />
                          </svg>
                          <span className="text-xs text-white/60 uppercase tracking-wide">
                            {song.type === 'youtube' ? 'YT' : 'Local'}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{song.title}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {favorites.includes(song.id) && (
                          <svg className="h-4 w-4 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                          </svg>
                        )}
                        <Button variant="ghost" size="icon" className="text-white/80 hover:bg-white/10 h-8 w-8">
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="4" y1="12" x2="20" y2="12" />
                            <line x1="4" y1="6" x2="20" y2="6" />
                            <line x1="4" y1="18" x2="20" y2="18" />
                          </svg>
                        </Button>
                        <div className="relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white/80 hover:bg-white/10 h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation()
                              setMenuOpenId(menuOpenId === song.id ? null : song.id)
                            }}
                          >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="12" cy="12" r="1" />
                              <circle cx="12" cy="5" r="1" />
                              <circle cx="12" cy="19" r="1" />
                            </svg>
                          </Button>
                          {menuOpenId === song.id && (
                            <div className="absolute right-0 top-full mt-1 z-50 min-w-[180px] rounded-md border border-white/20 bg-zinc-900 p-1 shadow-md">
                              <button
                                className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (onPlayNext) onPlayNext(song)
                                  setMenuOpenId(null)
                                }}
                              >
                                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                                  <polygon points="5 4 15 12 5 20 5 4" />
                                  <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2" />
                                </svg>
                                Reproducir siguiente
                              </button>
                              <button
                                className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (onAddToQueue) onAddToQueue(song)
                                  setMenuOpenId(null)
                                }}
                              >
                                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <line x1="12" y1="5" x2="12" y2="19" />
                                  <line x1="5" y1="12" x2="19" y2="12" />
                                  <line x1="22" y1="12" x2="22" y2="12" />
                                </svg>
                                Agregar a cola
                              </button>
                              {folders.length > 0 && (
                                <button
                                  className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSongToAdd(song)
                                    setShowAddToFolder(true)
                                    setMenuOpenId(null)
                                  }}
                                >
                                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
                                    <path d="M8 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8V5z" />
                                  </svg>
                                  Agregar a carpeta
                                </button>
                              )}
                              <button
                                className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (onToggleFavorite) onToggleFavorite(song.id)
                                  setMenuOpenId(null)
                                }}
                              >
                                <svg
                                  className="h-4 w-4"
                                  viewBox="0 0 24 24"
                                  fill={favorites.includes(song.id) ? "currentColor" : "none"}
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                </svg>
                                {favorites.includes(song.id) ? "Quitar de favoritos" : "Agregar a favoritos"}
                              </button>
                              <button
                                className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onDeleteSong(song.id)
                                  setMenuOpenId(null)
                                }}
                              >
                                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                                Eliminar
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          })()
        ) : activeTab === 2 ? (
          // Vista de Álbumes - todas las canciones del mismo artista van a un solo álbum conceptual
          (() => {
            const artistGroups: { [key: string]: { songs: Song[], cover: string, artist: string } } = {}
            filteredSongs.forEach(song => {
              const artistKey = song.artist
              if (!artistGroups[artistKey]) {
                artistGroups[artistKey] = {
                  songs: [],
                  cover: song.albumArt,
                  artist: song.artist
                }
              }
              artistGroups[artistKey].songs.push(song)
            })

            const sortedArtists = Object.keys(artistGroups).sort()

            return sortedArtists.map(artistKey => {
              const artist = artistGroups[artistKey]
              return (
                <div key={artistKey} className="mb-6">
                  {/* Encabezado del artista como álbum conceptual */}
                  <div className="flex items-center gap-4 mb-3 pb-2 border-b border-white/20">
                    <img
                      src={artist.cover || "/placeholder.svg"}
                      alt={artist.artist}
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                    <div>
                      <h3 className="text-lg font-semibold text-white">{artist.artist}</h3>
                      <p className="text-sm text-white/60">Colección de canciones</p>
                      <p className="text-xs text-white/40">{artist.songs.length} canciones</p>
                    </div>
                  </div>

                  {/* Canciones del artista */}
                  <div>
                    {artist.songs.sort((a: Song, b: Song) => a.title.localeCompare(b.title)).map((song: Song) => (
                      <div
                        key={song.id}
                        className="flex items-center justify-between border-b border-white/5 py-3 transition-colors hover:bg-white/5 cursor-pointer"
                        onClick={() => onSongSelect(song)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <svg
                              className="h-4 w-4 text-red-500"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <line x1="12" y1="20" x2="12" y2="10" />
                              <line x1="18" y1="20" x2="18" y2="4" />
                              <line x1="6" y1="20" x2="6" y2="16" />
                            </svg>
                            <span className="text-xs text-white/60 uppercase tracking-wide">
                              {song.type === 'youtube' ? 'YT' : 'Local'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{song.title}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {favorites.includes(song.id) && (
                            <svg className="h-4 w-4 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                            </svg>
                          )}
                          <Button variant="ghost" size="icon" className="text-white/80 hover:bg-white/10 h-8 w-8">
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <line x1="4" y1="12" x2="20" y2="12" />
                              <line x1="4" y1="6" x2="20" y2="6" />
                              <line x1="4" y1="18" x2="20" y2="18" />
                            </svg>
                          </Button>
                          <div className="relative">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-white/80 hover:bg-white/10 h-8 w-8"
                              onClick={(e) => {
                                e.stopPropagation()
                                setMenuOpenId(menuOpenId === song.id ? null : song.id)
                              }}
                            >
                              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="1" />
                                <circle cx="12" cy="5" r="1" />
                                <circle cx="12" cy="19" r="1" />
                              </svg>
                            </Button>
                            {menuOpenId === song.id && (
                              <div className="absolute right-0 top-full mt-1 z-50 min-w-[180px] rounded-md border border-white/20 bg-zinc-900 p-1 shadow-md">
                                <button
                                  className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (onPlayNext) onPlayNext(song)
                                    setMenuOpenId(null)
                                  }}
                                >
                                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                                    <polygon points="5 4 15 12 5 20 5 4" />
                                    <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2" />
                                  </svg>
                                  Reproducir siguiente
                                </button>
                                {folders.length > 0 && (
                                  <button
                                    className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setSongToAdd(song)
                                      setShowAddToFolder(true)
                                      setMenuOpenId(null)
                                    }}
                                  >
                                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
                                      <path d="M8 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8V5z" />
                                    </svg>
                                    Agregar a carpeta
                                  </button>
                                )}
                                <button
                                  className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (onToggleFavorite) onToggleFavorite(song.id)
                                    setMenuOpenId(null)
                                  }}
                                >
                                  <svg
                                    className="h-4 w-4"
                                    viewBox="0 0 24 24"
                                    fill={favorites.includes(song.id) ? "currentColor" : "none"}
                                    stroke="currentColor"
                                    strokeWidth="2"
                                  >
                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                  </svg>
                                  {favorites.includes(song.id) ? "Quitar de favoritos" : "Agregar a favoritos"}
                                </button>
                                <button
                                  className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onDeleteSong(song.id)
                                    setMenuOpenId(null)
                                  }}
                                >
                                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <polyline points="3 6 5 6 21 6" />
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                  </svg>
                                  Eliminar
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })
          })()
        ) : activeTab === 3 ? (
          // Vista de Carpetas
          activeFolder ? (
            // Vista de canciones dentro de la carpeta
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Button
                    variant="ghost"
                    onClick={() => onActiveFolderChange && onActiveFolderChange(null)}
                    className="text-white/80 hover:bg-white/10"
                  >
                    <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                    Volver a carpetas
                  </Button>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-white/60">
                      {folderSongs[activeFolder]?.length || 0} canciones
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-white/80 hover:bg-white/10"
                      title="Agregar canción local a esta carpeta"
                    >
                      <svg className="h-4 w-4 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      Agregar canción local
                    </Button>
                  </div>
                </div>
              {folderSongs[activeFolder]?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <svg className="h-16 w-16 text-white/40 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                    <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
                    <path d="M8 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8V5z" />
                  </svg>
                  <h3 className="text-lg font-medium text-white mb-2">Carpeta vacía</h3>
                  <p className="text-white/60">Agrega canciones a esta carpeta desde otras pestañas</p>
                </div>
              ) : (
                folderSongs[activeFolder]?.map(songId => {
                  const song = songs.find(s => s.id === songId)
                  if (!song) return null
                  return (
                    <div
                      key={song.id}
                      className="flex items-center justify-between border-b border-white/5 py-3 transition-colors hover:bg-white/5 cursor-pointer"
                      onClick={() => onSongSelect(song)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <svg
                            className="h-4 w-4 text-red-500"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <line x1="12" y1="20" x2="12" y2="10" />
                            <line x1="18" y1="20" x2="18" y2="4" />
                            <line x1="6" y1="20" x2="6" y2="16" />
                          </svg>
                          <span className="text-xs text-white/60 uppercase tracking-wide">
                            {song.type === 'youtube' ? 'YT' : 'Local'}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{song.title}</p>
                          <p className="text-xs text-white/60">{song.artist}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-white/80 hover:bg-white/10 h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRemoveSongFromFolder(song.id, activeFolder)
                          }}
                          title="Quitar de la carpeta"
                        >
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </Button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          ) : (
            // Vista de lista de carpetas
            folders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <svg className="h-16 w-16 text-white/40 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
                  <path d="M8 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8V5z" />
                </svg>
                <h3 className="text-lg font-medium text-white mb-2">No hay carpetas</h3>
                <p className="text-white/60 mb-4">Crea tu primera carpeta para organizar tus canciones</p>
                <Button
                  onClick={() => setShowCreateFolder(true)}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Crear carpeta
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {folders.map((folderName) => (
                  <div
                    key={folderName}
                    className={`bg-white/5 border rounded-lg p-4 hover:bg-white/10 transition-colors cursor-pointer group relative ${
                      activeFolder === folderName ? 'border-red-500 bg-red-500/10' : 'border-white/10'
                    }`}
                    onClick={() => handleFolderClick(folderName)}
                  >
                    <div className="flex flex-col items-center text-center">
                      <svg className="h-12 w-12 text-white/60 mb-3 group-hover:text-white transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
                        <path d="M8 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8V5z" />
                      </svg>
                      <h4 className="text-sm font-medium text-white mb-1 truncate w-full">{folderName}</h4>
                      <p className="text-xs text-white/60">{folderSongs[folderName]?.length || 0} canciones</p>
                    </div>
                    {/* Botón de eliminar carpeta - visible al hacer hover */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-6 w-6 text-white/40 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteFolder(folderName)
                      }}
                      title="Eliminar carpeta"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </Button>
                  </div>
                ))}
              </div>
            )
          )
        ) : (
          // Vista normal para otras pestañas
          filteredSongs.map((song) => (
            <div
              key={song.id}
              className="flex items-center justify-between border-b border-white/10 py-4 transition-colors hover:bg-white/5 cursor-pointer"
              onClick={() => onSongSelect(song)}
            >
              <div className="flex items-center gap-4">
                <svg
                  className="h-5 w-5 text-red-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="12" y1="20" x2="12" y2="10" />
                  <line x1="18" y1="20" x2="18" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="16" />
                </svg>
                <div>
                  <p className="text-base font-medium text-white">{song.title}</p>
                  <p className="text-sm text-white/60">{song.artist}-Music</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {favorites.includes(song.id) && (
                  <svg className="h-5 w-5 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                )}
                <Button variant="ghost" size="icon" className="text-white/80 hover:bg-white/10">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                  </svg>
                </Button>
                <div className="relative">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-white/80 hover:bg-white/10"
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuOpenId(menuOpenId === song.id ? null : song.id)
                    }}
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="1" />
                      <circle cx="12" cy="5" r="1" />
                      <circle cx="12" cy="19" r="1" />
                    </svg>
                  </Button>
                  {menuOpenId === song.id && (
                    <div className="absolute right-0 top-full mt-1 z-50 min-w-[180px] rounded-md border border-white/20 bg-zinc-900 p-1 shadow-md">
                      <button
                        className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (onPlayNext) onPlayNext(song)
                          setMenuOpenId(null)
                        }}
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="5 4 15 12 5 20 5 4" />
                          <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2" />
                        </svg>
                        Reproducir siguiente
                      </button>
                      {folders.length > 0 && (
                        <button
                          className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSongToAdd(song)
                            setShowAddToFolder(true)
                            setMenuOpenId(null)
                          }}
                        >
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
                            <path d="M8 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8V5z" />
                          </svg>
                          Agregar a carpeta
                        </button>
                      )}
                      <button
                        className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (onToggleFavorite) onToggleFavorite(song.id)
                          setMenuOpenId(null)
                        }}
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill={favorites.includes(song.id) ? "currentColor" : "none"}
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                        {favorites.includes(song.id) ? "Quitar de favoritos" : "Agregar a favoritos"}
                      </button>
                      <button
                        className="w-full rounded-sm px-3 py-2 text-sm text-left hover:bg-white/10 text-white flex items-center gap-2"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDeleteSong(song.id)
                          setMenuOpenId(null)
                        }}
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                        Eliminar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Mini Player - Solo mostrar si hay canciones reales */}
      {songs.some((song: Song) => song.id !== 1) && (
        <div
          className="border-t border-white/10 bg-zinc-900 px-6 py-3 cursor-pointer hover:bg-zinc-800 transition-colors"
          onClick={() => onSongSelect(currentSong)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-pink-500 via-orange-400 to-purple-500 flex items-center justify-center">
                <svg className="h-6 w-6 text-white/60" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-white">{currentSong.title}</p>
                <p className="text-xs text-white/60">{currentSong.artist}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 text-white hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation()
                  onPlayPause()
                }}
              >
                {isPlaying ? (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 text-white hover:bg-white/10"
                onClick={(e) => e.stopPropagation()}
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 18V6l12 6-12 6z" />
                </svg>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 text-white hover:bg-white/10"
                onClick={(e) => e.stopPropagation()}
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="4" y1="18" x2="20" y2="18" />
                </svg>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
