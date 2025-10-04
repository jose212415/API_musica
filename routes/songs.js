const express = require('express');
const router = express.Router();
const Song = require('../models/Song');
const { songs } = require('../config/db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { validateSong, validateId } = require('../middleware/validators');

/**
 * GET /api/songs
 * Obtener todas las canciones (público)
 */
router.get('/', (req, res) => {
  try {
    const { genre, artist, search, limit = 50, offset = 0 } = req.query;

    let filteredSongs = [...songs];

    // Filtrar por género
    if (genre) {
      filteredSongs = filteredSongs.filter(s =>
        s.genre && s.genre.toLowerCase() === genre.toLowerCase()
      );
    }

    // Filtrar por artista
    if (artist) {
      filteredSongs = filteredSongs.filter(s =>
        s.artist.toLowerCase().includes(artist.toLowerCase())
      );
    }

    // Búsqueda general
    if (search) {
      const searchLower = search.toLowerCase();
      filteredSongs = filteredSongs.filter(s =>
        s.title.toLowerCase().includes(searchLower) ||
        s.artist.toLowerCase().includes(searchLower) ||
        (s.album && s.album.toLowerCase().includes(searchLower))
      );
    }

    // Paginación
    const total = filteredSongs.length;
    const paginatedSongs = filteredSongs.slice(
      parseInt(offset),
      parseInt(offset) + parseInt(limit)
    );

    res.json({
      songs: paginatedSongs.map(s => s.toJSON()),
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + parseInt(limit) < total
      }
    });
  } catch (error) {
    console.error('Error al obtener canciones:', error);
    res.status(500).json({
      error: 'Error al obtener canciones',
      code: 'FETCH_ERROR'
    });
  }
});

/**
 * GET /api/songs/:id
 * Obtener canción por ID (público)
 */
router.get('/:id', validateId, (req, res) => {
  try {
    const song = songs.find(s => s.id === req.params.id);

    if (!song) {
      return res.status(404).json({
        error: 'Canción no encontrada',
        code: 'SONG_NOT_FOUND'
      });
    }

    res.json(song.toJSON());
  } catch (error) {
    console.error('Error al obtener canción:', error);
    res.status(500).json({
      error: 'Error al obtener canción',
      code: 'FETCH_ERROR'
    });
  }
});

/**
 * POST /api/songs
 * Crear nueva canción (solo admin)
 */
router.post('/', authenticateToken, authorizeRole('admin'), validateSong, (req, res) => {
  try {
    const { title, artist, duration, genre, album } = req.body;

    const song = new Song(title, artist, duration, genre, album);
    songs.push(song);

    res.status(201).json({
      message: 'Canción creada exitosamente',
      song: song.toJSON()
    });
  } catch (error) {
    console.error('Error al crear canción:', error);
    res.status(500).json({
      error: 'Error al crear canción',
      code: 'CREATE_ERROR'
    });
  }
});

/**
 * PUT /api/songs/:id
 * Actualizar canción (solo admin)
 */
router.put('/:id', authenticateToken, authorizeRole('admin'), validateId, validateSong, (req, res) => {
  try {
    const song = songs.find(s => s.id === req.params.id);

    if (!song) {
      return res.status(404).json({
        error: 'Canción no encontrada',
        code: 'SONG_NOT_FOUND'
      });
    }

    const { title, artist, duration, genre, album } = req.body;

    song.title = title;
    song.artist = artist;
    song.duration = duration;
    song.genre = genre || song.genre;
    song.album = album || song.album;

    res.json({
      message: 'Canción actualizada exitosamente',
      song: song.toJSON()
    });
  } catch (error) {
    console.error('Error al actualizar canción:', error);
    res.status(500).json({
      error: 'Error al actualizar canción',
      code: 'UPDATE_ERROR'
    });
  }
});

/**
 * DELETE /api/songs/:id
 * Eliminar canción (solo admin)
 */
router.delete('/:id', authenticateToken, authorizeRole('admin'), validateId, (req, res) => {
  try {
    const index = songs.findIndex(s => s.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({
        error: 'Canción no encontrada',
        code: 'SONG_NOT_FOUND'
      });
    }

    songs.splice(index, 1);

    res.json({
      message: 'Canción eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error al eliminar canción:', error);
    res.status(500).json({
      error: 'Error al eliminar canción',
      code: 'DELETE_ERROR'
    });
  }
});

/**
 * POST /api/songs/:id/play
 * Incrementar contador de reproducciones (requiere autenticación)
 */
router.post('/:id/play', authenticateToken, validateId, (req, res) => {
  try {
    const song = songs.find(s => s.id === req.params.id);

    if (!song) {
      return res.status(404).json({
        error: 'Canción no encontrada',
        code: 'SONG_NOT_FOUND'
      });
    }

    song.play();

    res.json({
      message: 'Reproducción registrada',
      playCount: song.playCount
    });
  } catch (error) {
    console.error('Error al registrar reproducción:', error);
    res.status(500).json({
      error: 'Error al registrar reproducción',
      code: 'PLAY_ERROR'
    });
  }
});

module.exports = router;
