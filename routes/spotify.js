const express = require('express');
const router = express.Router();
const spotifyService = require('../services/spotifyService');
const { authenticateToken } = require('../middleware/auth');
const { query, param } = require('express-validator');

/**
 * ENDPOINTS DE SPOTIFY
 * Estos endpoints actúan como proxy seguro a la API de Spotify
 *
 * Beneficios de seguridad:
 * 1. Credenciales de Spotify NUNCA se exponen al cliente
 * 2. Caché reduce llamadas y mejora rendimiento
 * 3. Rate limiting protege contra abuso
 * 4. Validación de inputs
 * 5. Manejo centralizado de errores
 */

/**
 * GET /api/spotify/search
 * Buscar canciones, artistas o álbumes en Spotify
 * Requiere autenticación para evitar abuso
 */
router.get('/search',
  authenticateToken,
  [
    query('q')
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Query debe tener entre 1 y 100 caracteres'),
    query('type')
      .optional()
      .isIn(['track', 'artist', 'album', 'playlist'])
      .withMessage('Tipo debe ser: track, artist, album o playlist'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Límite debe estar entre 1 y 50')
  ],
  async (req, res) => {
    try {
      const { q, type = 'track', limit = 20 } = req.query;

      const data = await spotifyService.search(q, type, parseInt(limit));

      res.json({
        source: 'spotify',
        query: q,
        type: type,
        results: data
      });
    } catch (error) {
      console.error('Error en búsqueda de Spotify:', error);
      res.status(500).json({
        error: 'Error al buscar en Spotify',
        message: error.message,
        code: 'SPOTIFY_SEARCH_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/recommendations
 * Obtener recomendaciones de Spotify por género
 */
router.get('/recommendations',
  authenticateToken,
  [
    query('genre')
      .optional()
      .trim()
      .isLength({ min: 1, max: 50 }),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
  ],
  async (req, res) => {
    try {
      const { genre = 'pop', limit = 20 } = req.query;

      const data = await spotifyService.getRecommendations(genre, parseInt(limit));

      res.json({
        source: 'spotify',
        genre: genre,
        recommendations: data.tracks
      });
    } catch (error) {
      console.error('Error obteniendo recomendaciones:', error);
      res.status(500).json({
        error: 'Error al obtener recomendaciones',
        message: error.message,
        code: 'SPOTIFY_RECOMMENDATIONS_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/track/:id
 * Obtener información detallada de una canción
 */
router.get('/track/:id',
  authenticateToken,
  [
    param('id')
      .matches(/^[0-9A-Za-z]{22}$/)
      .withMessage('ID de Spotify inválido')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;

      const data = await spotifyService.getTrack(id);

      res.json({
        source: 'spotify',
        track: data
      });
    } catch (error) {
      console.error('Error obteniendo track:', error);
      res.status(error.message.includes('no configuradas') ? 503 : 500).json({
        error: 'Error al obtener información del track',
        message: error.message,
        code: 'SPOTIFY_TRACK_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/artist/:id
 * Obtener información de un artista
 */
router.get('/artist/:id',
  authenticateToken,
  [
    param('id')
      .matches(/^[0-9A-Za-z]{22}$/)
      .withMessage('ID de Spotify inválido')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;

      const data = await spotifyService.getArtist(id);

      res.json({
        source: 'spotify',
        artist: data
      });
    } catch (error) {
      console.error('Error obteniendo artista:', error);
      res.status(500).json({
        error: 'Error al obtener información del artista',
        message: error.message,
        code: 'SPOTIFY_ARTIST_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/artist/:id/top-tracks
 * Obtener las canciones más populares de un artista
 */
router.get('/artist/:id/top-tracks',
  authenticateToken,
  [
    param('id')
      .matches(/^[0-9A-Za-z]{22}$/)
      .withMessage('ID de Spotify inválido')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;

      const data = await spotifyService.getArtistTopTracks(id);

      res.json({
        source: 'spotify',
        tracks: data.tracks
      });
    } catch (error) {
      console.error('Error obteniendo top tracks:', error);
      res.status(500).json({
        error: 'Error al obtener top tracks del artista',
        message: error.message,
        code: 'SPOTIFY_TOP_TRACKS_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/categories
 * Obtener categorías de Spotify
 */
router.get('/categories',
  authenticateToken,
  [
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
  ],
  async (req, res) => {
    try {
      const { limit = 20 } = req.query;

      const data = await spotifyService.getCategories(parseInt(limit));

      res.json({
        source: 'spotify',
        categories: data.categories.items
      });
    } catch (error) {
      console.error('Error obteniendo categorías:', error);
      res.status(500).json({
        error: 'Error al obtener categorías',
        message: error.message,
        code: 'SPOTIFY_CATEGORIES_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/browse/:categoryId
 * Obtener playlists de una categoría
 */
router.get('/browse/:categoryId',
  authenticateToken,
  [
    param('categoryId')
      .trim()
      .isLength({ min: 1, max: 50 }),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
  ],
  async (req, res) => {
    try {
      const { categoryId } = req.params;
      const { limit = 20 } = req.query;

      const data = await spotifyService.getCategoryPlaylists(categoryId, parseInt(limit));

      res.json({
        source: 'spotify',
        category: categoryId,
        playlists: data.playlists.items
      });
    } catch (error) {
      console.error('Error obteniendo playlists de categoría:', error);
      res.status(500).json({
        error: 'Error al obtener playlists',
        message: error.message,
        code: 'SPOTIFY_CATEGORY_PLAYLISTS_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/play/:id
 * Reproducir una canción de Spotify
 * Retorna la URL de preview de 30 segundos
 */
router.get('/play/:id',
  authenticateToken,
  [
    param('id')
      .matches(/^[0-9A-Za-z]{22}$/)
      .withMessage('ID de Spotify inválido')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;

      const track = await spotifyService.getTrack(id);

      if (!track.preview_url) {
        return res.status(404).json({
          error: 'Esta canción no tiene preview disponible',
          code: 'NO_PREVIEW_AVAILABLE',
          track: {
            id: track.id,
            name: track.name,
            artists: track.artists.map(a => a.name).join(', '),
            album: track.album.name
          }
        });
      }

      res.json({
        message: 'Reproduciendo canción',
        track: {
          id: track.id,
          name: track.name,
          artists: track.artists.map(a => a.name).join(', '),
          album: track.album.name,
          preview_url: track.preview_url,
          duration_ms: track.duration_ms,
          external_url: track.external_urls.spotify
        }
      });
    } catch (error) {
      console.error('Error reproduciendo track:', error);
      res.status(500).json({
        error: 'Error al reproducir canción',
        message: error.message,
        code: 'SPOTIFY_PLAY_ERROR'
      });
    }
  }
);

/**
 * GET /api/spotify/cache/stats
 * Obtener estadísticas del caché (solo para debugging)
 */
router.get('/cache/stats',
  authenticateToken,
  async (req, res) => {
    try {
      const stats = spotifyService.getCacheStats();

      res.json({
        cache: stats,
        message: 'Estadísticas del caché de Spotify'
      });
    } catch (error) {
      res.status(500).json({
        error: 'Error al obtener estadísticas',
        code: 'CACHE_STATS_ERROR'
      });
    }
  }
);

module.exports = router;
