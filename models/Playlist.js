const { v4: uuidv4 } = require('uuid');

class Playlist {
  constructor(name, userId, description = '', isPublic = false) {
    this.id = uuidv4();
    this.name = name;
    this.userId = userId; // ID del usuario creador
    this.description = description;
    this.isPublic = isPublic;
    this.songs = []; // Array de IDs de canciones
    this.createdAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Agregar canción a la playlist
   */
  addSong(songId) {
    if (!this.songs.includes(songId)) {
      this.songs.push(songId);
      this.updatedAt = new Date().toISOString();
      return true;
    }
    return false;
  }

  /**
   * Remover canción de la playlist
   */
  removeSong(songId) {
    const index = this.songs.indexOf(songId);
    if (index > -1) {
      this.songs.splice(index, 1);
      this.updatedAt = new Date().toISOString();
      return true;
    }
    return false;
  }

  /**
   * Verificar si el usuario es el propietario
   */
  isOwner(userId) {
    return this.userId === userId;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      userId: this.userId,
      description: this.description,
      isPublic: this.isPublic,
      songs: this.songs,
      songCount: this.songs.length,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Playlist;
