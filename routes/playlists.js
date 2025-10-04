const express = require('express');
const router = express.Router();
const Playlist = require('../models/Playlist');
const Song = require('../models/Song');
const { playlists, songs } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { validatePlaylist, validateId } = require('../middleware/validators');
const spotifyService = require('../services/spotifyService');
const { param, body } = require('express-validator');

/**
 * GET /api/playlists
 * Obtener playlists públicas o del usuario autenticado
 */
router.get('/', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;

    // Obtener playlists públicas y las del usuario
    const userPlaylists = playlists.filter(p =>
      p.isPublic || p.userId === userId
    );

    res.json({
      playlists: userPlaylists.map(p => p.toJSON())
    });
  } catch (error) {
    console.error('Error al obtener playlists:', error);
    res.status(500).json({
      error: 'Error al obtener playlists',
      code: 'FETCH_ERROR'
    });
  }
});

/**
 * GET /api/playlists/:id
 * Obtener playlist por ID
 */
router.get('/:id', authenticateToken, validateId, (req, res) => {
  try {
    const playlist = playlists.find(p => p.id === req.params.id);

    if (!playlist) {
      return res.status(404).json({
        error: 'Playlist no encontrada',
        code: 'PLAYLIST_NOT_FOUND'
      });
    }

    // Verificar permisos (pública o del usuario)
    if (!playlist.isPublic && playlist.userId !== req.user.id) {
      return res.status(403).json({
        error: 'No tiene permisos para ver esta playlist',
        code: 'FORBIDDEN'
      });
    }

    // Incluir información de las canciones
    const playlistSongs = playlist.songs.map(songId => {
      const song = songs.find(s => s.id === songId);
      return song ? song.toJSON() : null;
    }).filter(s => s !== null);

    res.json({
      ...playlist.toJSON(),
      songsDetails: playlistSongs
    });
  } catch (error) {
    console.error('Error al obtener playlist:', error);
    res.status(500).json({
      error: 'Error al obtener playlist',
      code: 'FETCH_ERROR'
    });
  }
});

/**
 * POST /api/playlists
 * Crear nueva playlist
 */
router.post('/', authenticateToken, validatePlaylist, (req, res) => {
  try {
    const { name, description, isPublic } = req.body;
    const userId = req.user.id;

    const playlist = new Playlist(name, userId, description, isPublic);
    playlists.push(playlist);

    res.status(201).json({
      message: 'Playlist creada exitosamente',
      playlist: playlist.toJSON()
    });
  } catch (error) {
    console.error('Error al crear playlist:', error);
    res.status(500).json({
      error: 'Error al crear playlist',
      code: 'CREATE_ERROR'
    });
  }
});

/**
 * PUT /api/playlists/:id
 * Actualizar playlist
 */
router.put('/:id', authenticateToken, validateId, validatePlaylist, (req, res) => {
  try {
    const playlist = playlists.find(p => p.id === req.params.id);

    if (!playlist) {
      return res.status(404).json({
        error: 'Playlist no encontrada',
        code: 'PLAYLIST_NOT_FOUND'
      });
    }

    // Verificar que sea el propietario
    if (!playlist.isOwner(req.user.id)) {
      return res.status(403).json({
        error: 'No tiene permisos para modificar esta playlist',
        code: 'FORBIDDEN'
      });
    }

    const { name, description, isPublic } = req.body;

    playlist.name = name;
    playlist.description = description;
    playlist.isPublic = isPublic;
    playlist.updatedAt = new Date().toISOString();

    res.json({
      message: 'Playlist actualizada exitosamente',
      playlist: playlist.toJSON()
    });
  } catch (error) {
    console.error('Error al actualizar playlist:', error);
    res.status(500).json({
      error: 'Error al actualizar playlist',
      code: 'UPDATE_ERROR'
    });
  }
});

/**
 * DELETE /api/playlists/:id
 * Eliminar playlist
 */
router.delete('/:id', authenticateToken, validateId, (req, res) => {
  try {
    const index = playlists.findIndex(p => p.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({
        error: 'Playlist no encontrada',
        code: 'PLAYLIST_NOT_FOUND'
      });
    }

    const playlist = playlists[index];

    // Verificar que sea el propietario
    if (!playlist.isOwner(req.user.id)) {
      return res.status(403).json({
        error: 'No tiene permisos para eliminar esta playlist',
        code: 'FORBIDDEN'
      });
    }

    playlists.splice(index, 1);

    res.json({
      message: 'Playlist eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error al eliminar playlist:', error);
    res.status(500).json({
      error: 'Error al eliminar playlist',
      code: 'DELETE_ERROR'
    });
  }
});

/**
 * POST /api/playlists/:id/songs/:songId
 * Agregar canción a playlist
 */
router.post('/:id/songs/:songId', authenticateToken, validateId, (req, res) => {
  try {
    const playlist = playlists.find(p => p.id === req.params.id);

    if (!playlist) {
      return res.status(404).json({
        error: 'Playlist no encontrada',
        code: 'PLAYLIST_NOT_FOUND'
      });
    }

    // Verificar que sea el propietario
    if (!playlist.isOwner(req.user.id)) {
      return res.status(403).json({
        error: 'No tiene permisos para modificar esta playlist',
        code: 'FORBIDDEN'
      });
    }

    // Verificar que la canción exista
    const song = songs.find(s => s.id === req.params.songId);
    if (!song) {
      return res.status(404).json({
        error: 'Canción no encontrada',
        code: 'SONG_NOT_FOUND'
      });
    }

    const added = playlist.addSong(req.params.songId);

    if (!added) {
      return res.status(409).json({
        error: 'La canción ya está en la playlist',
        code: 'SONG_ALREADY_IN_PLAYLIST'
      });
    }

    res.json({
      message: 'Canción agregada a la playlist',
      playlist: playlist.toJSON()
    });
  } catch (error) {
    console.error('Error al agregar canción:', error);
    res.status(500).json({
      error: 'Error al agregar canción',
      code: 'ADD_SONG_ERROR'
    });
  }
});

/**
 * DELETE /api/playlists/:id/songs/:songId
 * Remover canción de playlist
 */
router.delete('/:id/songs/:songId', authenticateToken, validateId, (req, res) => {
  try {
    const playlist = playlists.find(p => p.id === req.params.id);

    if (!playlist) {
      return res.status(404).json({
        error: 'Playlist no encontrada',
        code: 'PLAYLIST_NOT_FOUND'
      });
    }

    // Verificar que sea el propietario
    if (!playlist.isOwner(req.user.id)) {
      return res.status(403).json({
        error: 'No tiene permisos para modificar esta playlist',
        code: 'FORBIDDEN'
      });
    }

    const removed = playlist.removeSong(req.params.songId);

    if (!removed) {
      return res.status(404).json({
        error: 'La canción no está en la playlist',
        code: 'SONG_NOT_IN_PLAYLIST'
      });
    }

    res.json({
      message: 'Canción removida de la playlist',
      playlist: playlist.toJSON()
    });
  } catch (error) {
    console.error('Error al remover canción:', error);
    res.status(500).json({
      error: 'Error al remover canción',
      code: 'REMOVE_SONG_ERROR'
    });
  }
});

/**
 * POST /api/playlists/:id/spotify/:spotifyId
 * Agregar canción de Spotify a playlist
 * Obtiene la información de Spotify y crea una canción local
 */
router.post('/:id/spotify/:spotifyId',
  authenticateToken,
  [
    param('id').isUUID().withMessage('ID de playlist inválido'),
    param('spotifyId')
      .matches(/^[0-9A-Za-z]{22}$/)
      .withMessage('ID de Spotify inválido')
  ],
  async (req, res) => {
    try {
      const playlist = playlists.find(p => p.id === req.params.id);

      if (!playlist) {
        return res.status(404).json({
          error: 'Playlist no encontrada',
          code: 'PLAYLIST_NOT_FOUND'
        });
      }

      // Verificar que sea el propietario
      if (!playlist.isOwner(req.user.id)) {
        return res.status(403).json({
          error: 'No tiene permisos para modificar esta playlist',
          code: 'FORBIDDEN'
        });
      }

      // Obtener información de la canción desde Spotify
      const spotifyTrack = await spotifyService.getTrack(req.params.spotifyId);

      // Verificar si la canción ya existe en nuestra base de datos (por ID de Spotify)
      let song = songs.find(s => s.spotifyId === spotifyTrack.id);

      if (!song) {
        // Crear nueva canción desde datos de Spotify
        song = new Song(
          spotifyTrack.name,
          spotifyTrack.artists.map(a => a.name).join(', '),
          Math.floor(spotifyTrack.duration_ms / 1000), // convertir a segundos
          spotifyTrack.album.genres?.[0] || 'Unknown',
          spotifyTrack.album.name
        );

        // Agregar campos de Spotify
        song.spotifyId = spotifyTrack.id;
        song.spotifyUrl = spotifyTrack.external_urls.spotify;
        song.previewUrl = spotifyTrack.preview_url;
        song.albumCover = spotifyTrack.album.images[0]?.url;
        song.popularity = spotifyTrack.popularity;

        songs.push(song);
      }

      // Agregar canción a la playlist
      const added = playlist.addSong(song.id);

      if (!added) {
        return res.status(409).json({
          error: 'La canción ya está en la playlist',
          code: 'SONG_ALREADY_IN_PLAYLIST'
        });
      }

      res.json({
        message: 'Canción de Spotify agregada a la playlist',
        playlist: playlist.toJSON(),
        song: song.toJSON()
      });
    } catch (error) {
      console.error('Error al agregar canción de Spotify:', error);
      res.status(500).json({
        error: 'Error al agregar canción de Spotify',
        message: error.message,
        code: 'ADD_SPOTIFY_SONG_ERROR'
      });
    }
  }
);

module.exports = router;
