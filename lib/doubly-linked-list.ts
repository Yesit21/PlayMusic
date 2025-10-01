export class SongNode {
  id: number
  title: string
  artist: string
  duration: number
  albumArt: string
  audioUrl?: string
  type: "local" | "youtube"
  videoId?: string
  prev: SongNode | null = null
  next: SongNode | null = null

  constructor(
    id: number,
    title: string,
    artist: string,
    duration: number,
    albumArt: string,
    audioUrl?: string,
    type: "local" | "youtube" = "local",
    videoId?: string,
  ) {
    this.id = id
    this.title = title
    this.artist = artist
    this.duration = duration
    this.albumArt = albumArt
    this.audioUrl = audioUrl
    this.type = type
    this.videoId = videoId
  }
}

export class DoublyLinkedList {
  head: SongNode | null = null
  tail: SongNode | null = null
  size = 0

  // Agregar canción al final de la lista
  append(song: SongNode): void {
    if (!this.head) {
      this.head = song
      this.tail = song
    } else {
      song.prev = this.tail
      if (this.tail) {
        this.tail.next = song
      }
      this.tail = song
    }
    this.size++
  }

  // Eliminar canción por ID
  remove(id: number): boolean {
    let current = this.head

    while (current) {
      if (current.id === id) {
        if (current.prev) {
          current.prev.next = current.next
        } else {
          this.head = current.next
        }

        if (current.next) {
          current.next.prev = current.prev
        } else {
          this.tail = current.prev
        }

        this.size--
        return true
      }
      current = current.next
    }

    return false
  }

  // Obtener canción por ID
  find(id: number): SongNode | null {
    let current = this.head

    while (current) {
      if (current.id === id) {
        return current
      }
      current = current.next
    }

    return null
  }

  // Obtener siguiente canción
  getNext(currentId: number): SongNode | null {
    const current = this.find(currentId)
    return current?.next || this.head
  }

  // Obtener canción anterior
  getPrev(currentId: number): SongNode | null {
    const current = this.find(currentId)
    return current?.prev || this.tail
  }

  // Convertir a array
  toArray(): SongNode[] {
    const result: SongNode[] = []
    let current = this.head

    while (current) {
      result.push(current)
      current = current.next
    }

    return result
  }

  // Cargar desde array
  fromArray(songs: any[]): void {
    this.head = null
    this.tail = null
    this.size = 0

    songs.forEach((song) => {
      const node = new SongNode(
        song.id,
        song.title,
        song.artist,
        song.duration,
        song.albumArt,
        song.audioUrl,
        song.type,
        song.videoId,
      )
      this.append(node)
    })
  }

  // Insertar canción en posición específica
  insertAt(position: number, song: SongNode): boolean {
    if (position < 0 || position > this.size) {
      return false
    }

    if (position === 0) {
      // Insertar al inicio
      song.next = this.head
      song.prev = null
      if (this.head) {
        this.head.prev = song
      }
      this.head = song
      if (!this.tail) {
        this.tail = song
      }
      this.size++
      return true
    }

    if (position === this.size) {
      // Insertar al final
      this.append(song)
      return true
    }

    // Insertar en medio
    let current = this.head
    let index = 0

    while (current && index < position) {
      current = current.next
      index++
    }

    if (current) {
      song.next = current
      song.prev = current.prev
      if (current.prev) {
        current.prev.next = song
      }
      current.prev = song
      this.size++
      return true
    }

    return false
  }
}
