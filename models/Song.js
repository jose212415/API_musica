const { v4: uuidv4 } = require('uuid');

class Song {
  constructor(title, artist, duration, genre = null, album = null) {
    this.id = uuidv4();
    this.title = title;
    this.artist = artist;
    this.duration = duration; // en segundos
    this.genre = genre;
    this.album = album;
    this.createdAt = new Date().toISOString();
    this.playCount = 0;
  }

  /**
   * Incrementar contador de reproducciones
   */
  play() {
    this.playCount++;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      artist: this.artist,
      duration: this.duration,
      genre: this.genre,
      album: this.album,
      playCount: this.playCount,
      createdAt: this.createdAt
    };
  }
}

module.exports = Song;
