const axios = require('axios');
const NodeCache = require('node-cache');

// Cache para tokens y datos de Spotify
// stdTTL: tiempo de vida en segundos (3600 = 1 hora)
const cache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

/**
 * Servicio para interactuar con Spotify Web API
 * Implementa seguridad mediante:
 * - Ocultación de credenciales
 * - Caché para reducir llamadas
 * - Manejo de errores
 * - Rate limiting implícito
 */
class SpotifyService {
  constructor() {
    this.clientId = process.env.SPOTIFY_CLIENT_ID;
    this.clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
    this.baseURL = 'https://api.spotify.com/v1';
    this.authURL = 'https://accounts.spotify.com/api/token';
    this.accessToken = null;
    this.tokenExpiry = null;
  }

  /**
   * Obtener token de acceso usando Client Credentials Flow
   * Seguridad: Las credenciales nunca se exponen al cliente
   */
  async getAccessToken() {
    try {
      // Verificar si hay token en caché
      const cachedToken = cache.get('spotify_access_token');
      if (cachedToken) {
        return cachedToken;
      }

      // Verificar credenciales
      if (!this.clientId || !this.clientSecret ||
          this.clientId === 'tu_client_id_aqui' ||
          this.clientSecret === 'tu_client_secret_aqui') {
        throw new Error('Credenciales de Spotify no configuradas');
      }

      const auth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

      const response = await axios.post(
        this.authURL,
        'grant_type=client_credentials',
        {
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 10000 // Timeout de 10 segundos
        }
      );

      this.accessToken = response.data.access_token;
      const expiresIn = response.data.expires_in;

      // Guardar en caché (restar 5 minutos para renovar antes)
      cache.set('spotify_access_token', this.accessToken, expiresIn - 300);

      return this.accessToken;
    } catch (error) {
      console.error('Error obteniendo token de Spotify:', error.message);
      throw new Error('No se pudo autenticar con Spotify API');
    }
  }

  /**
   * Realizar request a Spotify API con manejo de errores
   */
  async makeRequest(endpoint, params = {}) {
    try {
      const token = await this.getAccessToken();

      const response = await axios.get(`${this.baseURL}${endpoint}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params,
        timeout: 10000
      });

      return response.data;
    } catch (error) {
      if (error.response) {
        // Error de la API de Spotify
        console.error('Spotify API Error:', error.response.status, error.response.data);

        if (error.response.status === 401) {
          // Token expirado, limpiar caché e intentar nuevamente
          cache.del('spotify_access_token');
          throw new Error('Token de Spotify expirado');
        }

        if (error.response.status === 429) {
          // Rate limit de Spotify
          throw new Error('Límite de rate de Spotify excedido');
        }

        throw new Error(`Error de Spotify API: ${error.response.status}`);
      }

      throw new Error('Error de conexión con Spotify');
    }
  }

  /**
   * Buscar canciones, artistas o álbumes
   * Implementa caché para reducir llamadas a Spotify
   */
  async search(query, type = 'track', limit = 20) {
    try {
      // Verificar caché
      const cacheKey = `search_${query}_${type}_${limit}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest('/search', {
        q: query,
        type: type,
        limit: limit,
        market: 'US'
      });

      // Guardar en caché por 30 minutos
      cache.set(cacheKey, data, 1800);

      return data;
    } catch (error) {
      console.error('Error en búsqueda de Spotify:', error.message);
      throw error;
    }
  }

  /**
   * Obtener canciones populares por género/categoría
   */
  async getRecommendations(seed_genres = 'pop', limit = 20) {
    try {
      const cacheKey = `recommendations_${seed_genres}_${limit}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest('/recommendations', {
        seed_genres: seed_genres,
        limit: limit,
        market: 'US'
      });

      cache.set(cacheKey, data, 3600); // 1 hora
      return data;
    } catch (error) {
      console.error('Error obteniendo recomendaciones:', error.message);
      throw error;
    }
  }

  /**
   * Obtener información de un track específico
   */
  async getTrack(trackId) {
    try {
      const cacheKey = `track_${trackId}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest(`/tracks/${trackId}`);

      cache.set(cacheKey, data, 3600); // 1 hora
      return data;
    } catch (error) {
      console.error('Error obteniendo track:', error.message);
      throw error;
    }
  }

  /**
   * Obtener varios tracks
   */
  async getTracks(trackIds) {
    try {
      const cacheKey = `tracks_${trackIds.join(',')}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest('/tracks', {
        ids: trackIds.join(',')
      });

      cache.set(cacheKey, data, 3600);
      return data;
    } catch (error) {
      console.error('Error obteniendo tracks:', error.message);
      throw error;
    }
  }

  /**
   * Obtener artista por ID
   */
  async getArtist(artistId) {
    try {
      const cacheKey = `artist_${artistId}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest(`/artists/${artistId}`);

      cache.set(cacheKey, data, 3600);
      return data;
    } catch (error) {
      console.error('Error obteniendo artista:', error.message);
      throw error;
    }
  }

  /**
   * Obtener top tracks de un artista
   */
  async getArtistTopTracks(artistId) {
    try {
      const cacheKey = `artist_top_${artistId}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest(`/artists/${artistId}/top-tracks`, {
        market: 'US'
      });

      cache.set(cacheKey, data, 3600);
      return data;
    } catch (error) {
      console.error('Error obteniendo top tracks:', error.message);
      throw error;
    }
  }

  /**
   * Obtener categorías disponibles
   */
  async getCategories(limit = 20) {
    try {
      const cacheKey = `categories_${limit}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest('/browse/categories', {
        limit: limit,
        country: 'US'
      });

      cache.set(cacheKey, data, 7200); // 2 horas
      return data;
    } catch (error) {
      console.error('Error obteniendo categorías:', error.message);
      throw error;
    }
  }

  /**
   * Obtener playlists de una categoría
   */
  async getCategoryPlaylists(categoryId, limit = 20) {
    try {
      const cacheKey = `category_playlists_${categoryId}_${limit}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const data = await this.makeRequest(`/browse/categories/${categoryId}/playlists`, {
        limit: limit,
        country: 'US'
      });

      cache.set(cacheKey, data, 3600);
      return data;
    } catch (error) {
      console.error('Error obteniendo playlists de categoría:', error.message);
      throw error;
    }
  }

  /**
   * Limpiar caché (útil para testing)
   */
  clearCache() {
    cache.flushAll();
  }

  /**
   * Obtener estadísticas de caché
   */
  getCacheStats() {
    return cache.getStats();
  }
}

module.exports = new SpotifyService();
