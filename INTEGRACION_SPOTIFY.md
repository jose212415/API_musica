# 🎵 Integración con Spotify Web API

## Guía de Configuración y Uso

---

## 📋 Descripción

Este proyecto integra la **Spotify Web API** para proporcionar datos reales de canciones, artistas, álbumes y playlists, mientras mantiene un alto nivel de seguridad mediante:

- ✅ Protección de credenciales (nunca expuestas al cliente)
- ✅ Autenticación JWT para acceder a endpoints de Spotify
- ✅ Caché inteligente para reducir llamadas a la API
- ✅ Rate limiting para prevenir abuso
- ✅ Validación de inputs
- ✅ Manejo centralizado de errores

---

## 🚀 Configuración Inicial

### 1. Obtener Credenciales de Spotify

1. Ve a [Spotify for Developers](https://developer.spotify.com/dashboard)
2. Inicia sesión con tu cuenta de Spotify
3. Click en "Create an App"
4. Completa los datos:
   - **App name**: Secure Music API
   - **App description**: API segura con integración de Spotify
   - **Redirect URIs**: (dejar vacío por ahora)
5. Acepta los términos y crea la app
6. Copia el **Client ID** y **Client Secret**

### 2. Configurar Variables de Entorno

Edita el archivo `.env`:

```env
PORT=3000
JWT_SECRET=supersecretkey12345678901234567890
JWT_EXPIRES_IN=1h
NODE_ENV=development

# Spotify API Credentials
SPOTIFY_CLIENT_ID=tu_client_id_copiado_aqui
SPOTIFY_CLIENT_SECRET=tu_client_secret_copiado_aqui
```

⚠️ **IMPORTANTE**:
- Nunca subas el archivo `.env` a Git
- En producción, usa variables de entorno del sistema o servicios como AWS Secrets Manager

### 3. Instalar Dependencias

```bash
npm install
```

Las nuevas dependencias para Spotify son:
- **axios**: Cliente HTTP para llamadas a Spotify API
- **node-cache**: Sistema de caché en memoria

### 4. Ejecutar el Proyecto

```bash
npm run dev
```

---

## 🔒 Arquitectura de Seguridad

### Flujo de Autenticación

```
┌─────────────────────────────────────────────┐
│         Cliente (Frontend)                  │
│  - Usuario inicia sesión                    │
│  - Recibe JWT de nuestra API                │
└────────────────┬────────────────────────────┘
                 │
                 │ Incluye JWT en requests
                 ▼
┌─────────────────────────────────────────────┐
│      Nuestra API (Middleware)               │
│  1. Verifica JWT del usuario                │
│  2. Valida permisos                         │
│  3. Sanitiza inputs                         │
└────────────────┬────────────────────────────┘
                 │
                 │ Request autorizado
                 ▼
┌─────────────────────────────────────────────┐
│      Spotify Service                        │
│  1. Obtiene token de Spotify (Client Cred.) │
│  2. Verifica caché                          │
│  3. Hace request a Spotify API              │
│  4. Guarda en caché                         │
└────────────────┬────────────────────────────┘
                 │
                 │ Token de Spotify (oculto al cliente)
                 ▼
┌─────────────────────────────────────────────┐
│         Spotify Web API                     │
│  - Devuelve datos de canciones, artistas   │
└─────────────────────────────────────────────┘
```

### Protección de Credenciales

**❌ NUNCA hacer esto:**
```javascript
// En el frontend - MAL
const spotifyToken = 'BQDxyz...'; // Token expuesto
fetch('https://api.spotify.com/v1/search?q=queen', {
  headers: { Authorization: `Bearer ${spotifyToken}` }
});
```

**✅ HACER esto:**
```javascript
// En el frontend - BIEN
const userToken = localStorage.getItem('accessToken'); // Nuestro JWT
fetch('/api/spotify/search?q=queen', {
  headers: { Authorization: `Bearer ${userToken}` } // Solo nuestro JWT
});
```

El backend maneja las credenciales de Spotify:
```javascript
// En el backend - spotifyService.js
async getAccessToken() {
  const auth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
  // Credenciales NUNCA enviadas al cliente
}
```

---

## 📚 Endpoints Disponibles

### 1. Buscar en Spotify

**Endpoint**: `GET /api/spotify/search`

**Headers**:
```
Authorization: Bearer {tu_jwt_token}
```

**Query Parameters**:
- `q` (string, requerido): Término de búsqueda
- `type` (string, opcional): Tipo (track, artist, album, playlist) - default: track
- `limit` (number, opcional): Límite de resultados (1-50) - default: 20

**Ejemplo**:
```bash
curl -X GET "http://localhost:3000/api/spotify/search?q=bohemian%20rhapsody&type=track&limit=10" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Respuesta**:
```json
{
  "source": "spotify",
  "query": "bohemian rhapsody",
  "type": "track",
  "results": {
    "tracks": {
      "items": [
        {
          "id": "3z8h0TU7ReDPLIbEnYhWZb",
          "name": "Bohemian Rhapsody - Remastered 2011",
          "artists": [{"name": "Queen", "id": "..."}],
          "album": {...},
          "duration_ms": 354947,
          "popularity": 82,
          "preview_url": "https://...",
          "external_urls": {"spotify": "https://open.spotify.com/track/..."}
        }
      ]
    }
  }
}
```

---

### 2. Obtener Recomendaciones

**Endpoint**: `GET /api/spotify/recommendations`

**Headers**:
```
Authorization: Bearer {tu_jwt_token}
```

**Query Parameters**:
- `genre` (string, opcional): Género musical - default: pop
- `limit` (number, opcional): Límite de resultados (1-50) - default: 20

**Géneros soportados**: pop, rock, hip-hop, jazz, classical, electronic, latin, reggae, metal, indie, country, blues, folk, etc.

**Ejemplo**:
```bash
curl -X GET "http://localhost:3000/api/spotify/recommendations?genre=rock&limit=15" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 3. Obtener Información de Track

**Endpoint**: `GET /api/spotify/track/:id`

**Headers**:
```
Authorization: Bearer {tu_jwt_token}
```

**Parámetros**:
- `id` (string): ID de Spotify del track (22 caracteres alfanuméricos)

**Ejemplo**:
```bash
curl -X GET "http://localhost:3000/api/spotify/track/3z8h0TU7ReDPLIbEnYhWZb" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 4. Obtener Información de Artista

**Endpoint**: `GET /api/spotify/artist/:id`

**Ejemplo**:
```bash
curl -X GET "http://localhost:3000/api/spotify/artist/1dfeR4HaWDbWqFHLkxsg1d" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 5. Top Tracks de Artista

**Endpoint**: `GET /api/spotify/artist/:id/top-tracks`

**Ejemplo**:
```bash
curl -X GET "http://localhost:3000/api/spotify/artist/1dfeR4HaWDbWqFHLkxsg1d/top-tracks" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 6. Obtener Categorías

**Endpoint**: `GET /api/spotify/categories`

**Query Parameters**:
- `limit` (number, opcional): Límite de resultados (1-50) - default: 20

**Ejemplo**:
```bash
curl -X GET "http://localhost:3000/api/spotify/categories?limit=20" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 7. Playlists por Categoría

**Endpoint**: `GET /api/spotify/browse/:categoryId`

**Ejemplo**:
```bash
curl -X GET "http://localhost:3000/api/spotify/browse/pop" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 🗄️ Sistema de Caché

### Implementación

El sistema usa **node-cache** para almacenar respuestas de Spotify:

```javascript
const cache = new NodeCache({
  stdTTL: 3600,      // Tiempo de vida por defecto: 1 hora
  checkperiod: 600   // Verificar expiración cada 10 minutos
});
```

### Tiempos de Caché por Tipo

| Tipo de Dato | TTL (segundos) | Razón |
|--------------|----------------|-------|
| Access Token | expires_in - 300 | Renovar 5 min antes de expirar |
| Búsquedas | 1800 (30 min) | Resultados pueden cambiar frecuentemente |
| Recomendaciones | 3600 (1 hora) | Más estables |
| Tracks | 3600 (1 hora) | Datos raramente cambian |
| Artistas | 3600 (1 hora) | Datos raramente cambian |
| Categorías | 7200 (2 horas) | Muy estables |

### Beneficios del Caché

1. **Reducción de Latencia**: Respuestas instantáneas para datos cacheados
2. **Menor Costo**: Menos llamadas a Spotify API
3. **Mejor Performance**: Reduce carga en ambos servidores
4. **Rate Limit Protection**: Evita exceder límites de Spotify

### Estadísticas de Caché

**Endpoint**: `GET /api/spotify/cache/stats`

```bash
curl -X GET "http://localhost:3000/api/spotify/cache/stats" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Respuesta**:
```json
{
  "cache": {
    "keys": 45,
    "hits": 1234,
    "misses": 234,
    "ksize": 45,
    "vsize": 234567
  },
  "message": "Estadísticas del caché de Spotify"
}
```

---

## 🛡️ Validaciones de Seguridad

### Validaciones Implementadas

```javascript
// Validación de búsqueda
query('q')
  .trim()
  .isLength({ min: 1, max: 100 })
  .withMessage('Query debe tener entre 1 y 100 caracteres')

// Validación de tipo
query('type')
  .optional()
  .isIn(['track', 'artist', 'album', 'playlist'])
  .withMessage('Tipo debe ser: track, artist, album o playlist')

// Validación de límite
query('limit')
  .optional()
  .isInt({ min: 1, max: 50 })
  .withMessage('Límite debe estar entre 1 y 50')

// Validación de ID de Spotify (22 caracteres alfanuméricos)
param('id')
  .matches(/^[0-9A-Za-z]{22}$/)
  .withMessage('ID de Spotify inválido')
```

### Sanitización

Todos los inputs pasan por el middleware de sanitización:
```javascript
sanitizeInput(req, res, next)
```

Elimina caracteres potencialmente peligrosos: `< >`

---

## ⚠️ Manejo de Errores

### Errores Comunes

#### 1. Credenciales No Configuradas

**Error**:
```json
{
  "error": "No se pudo autenticar con Spotify API",
  "message": "Credenciales de Spotify no configuradas",
  "code": "SPOTIFY_SEARCH_ERROR"
}
```

**Solución**: Configurar `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET` en `.env`

---

#### 2. Token de Usuario Expirado

**Error**:
```json
{
  "error": "Token expirado",
  "code": "TOKEN_EXPIRED"
}
```

**Solución**: Refrescar el token usando `/api/auth/refresh`

---

#### 3. Rate Limit de Spotify

**Error**:
```json
{
  "error": "Límite de rate de Spotify excedido",
  "code": "SPOTIFY_SEARCH_ERROR"
}
```

**Solución**: Esperar antes de hacer más requests. El caché ayuda a prevenir esto.

---

#### 4. Sin Autenticación

**Error**:
```json
{
  "error": "Acceso denegado. Token no proporcionado.",
  "code": "NO_TOKEN"
}
```

**Solución**: Incluir header `Authorization: Bearer {token}`

---

## 📊 Flujo de Usuario en la Interfaz

### 1. Iniciar Sesión

1. Usuario ingresa credenciales
2. Recibe JWT de nuestra API
3. JWT se guarda en localStorage

### 2. Buscar Canciones

1. Usuario escribe búsqueda (ej: "Queen")
2. Click en "Buscar en Spotify"
3. Frontend envía request con JWT
4. Backend valida JWT
5. Backend busca en Spotify (o caché)
6. Se muestran resultados con:
   - Portada del álbum
   - Nombre de la canción
   - Artistas
   - Duración
   - Popularidad
   - Link a Spotify

### 3. Ver Recomendaciones

1. Usuario selecciona género
2. Click en "Obtener Recomendaciones"
3. Se cargan 20 canciones recomendadas del género

### 4. Explorar Categorías

1. Usuario click en tab "Categorías"
2. Se cargan automáticamente categorías de Spotify
3. Muestra géneros y estilos disponibles

---

## 🔐 Mejores Prácticas Implementadas

### 1. Separación de Responsabilidades

```
Frontend (public/app.js)
  └─> Solo maneja UI y JWT propio

Backend (routes/spotify.js)
  └─> Valida requests de usuarios

Servicio (services/spotifyService.js)
  └─> Maneja credenciales de Spotify
  └─> Implementa caché
  └─> Maneja errores de Spotify
```

### 2. Principio de Mínimo Privilegio

- El cliente **nunca** ve credenciales de Spotify
- El cliente **solo** puede hacer lo que permita su JWT
- Rate limiting protege contra abuso

### 3. Defense in Depth (Defensa en Profundidad)

Capas de seguridad:
1. CORS - Controla orígenes
2. Rate Limiting - Previene abuso
3. JWT Validation - Verifica identidad
4. Input Validation - Valida datos
5. Input Sanitization - Limpia datos
6. Error Handling - No expone detalles internos

### 4. Logging y Monitoreo

```javascript
console.error('Error obteniendo token de Spotify:', error.message);
console.error('Spotify API Error:', error.response.status);
```

En producción, usar herramientas como:
- Winston/Bunyan para logging estructurado
- Sentry para tracking de errores
- Prometheus para métricas

---

## 🚀 Optimizaciones de Performance

### 1. Caché Multinivel

```
Request → Caché Local → Spotify API
             ↓ (hit)
          Response
```

### 2. Timeouts

Todas las requests tienen timeout de 10 segundos:
```javascript
timeout: 10000
```

Previene requests colgados.

### 3. Compresión de Respuestas

Las respuestas de Spotify se cachean completas, reduciendo procesamiento.

---

## 🧪 Testing

### Probar la Integración

1. **Login**:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@music.com","password":"User123!"}'
```

Copiar el `accessToken` de la respuesta.

2. **Buscar en Spotify**:
```bash
curl -X GET "http://localhost:3000/api/spotify/search?q=queen&type=track" \
  -H "Authorization: Bearer {accessToken_copiado}"
```

3. **Verificar Caché** (segunda búsqueda será más rápida):
```bash
# Misma búsqueda - debería usar caché
curl -X GET "http://localhost:3000/api/spotify/search?q=queen&type=track" \
  -H "Authorization: Bearer {accessToken_copiado}"
```

---

## 📈 Monitoreo en Producción

### Métricas Clave

1. **Cache Hit Rate**: % de requests servidos desde caché
2. **Spotify API Latency**: Tiempo de respuesta de Spotify
3. **Error Rate**: % de requests que fallan
4. **Token Refresh Rate**: Frecuencia de renovación de tokens

### Alertas Recomendadas

- Cache hit rate < 50%
- Spotify API errors > 5%
- Token refresh failures
- Rate limit exceeded

---

## 🔄 Actualización de Tokens

### Client Credentials Flow

Este proyecto usa **Client Credentials Flow** de Spotify:

**Ventajas**:
- ✅ Más simple de implementar
- ✅ No requiere interacción del usuario con Spotify
- ✅ Suficiente para datos públicos

**Limitaciones**:
- ❌ No puede acceder a datos privados del usuario
- ❌ No puede controlar playback
- ❌ No puede modificar playlists de usuarios

Para features avanzadas, considerar **Authorization Code Flow**.

---

## 📝 Notas Adicionales

### Rate Limits de Spotify

Spotify no publica límites exactos, pero generalmente:
- **Sin caché**: ~100-500 requests/segundo
- **Con nuestra implementación**: El caché reduce drásticamente las llamadas

### Costos

Spotify Web API es **gratuita** para uso razonable.

### Alternativas

Si necesitas más datos o menos restricciones:
- **Spotify Premium API**: Para playback control
- **MusicBrainz**: Base de datos abierta de música
- **Last.fm API**: Estadísticas y scrobbling

---

## 🎯 Resumen

La integración con Spotify Web API proporciona:

✅ **Datos Reales** de millones de canciones
✅ **Seguridad** mediante ocultación de credenciales
✅ **Performance** con caché inteligente
✅ **Protección** con autenticación JWT
✅ **Escalabilidad** mediante rate limiting

Todo mientras mantiene las mejores prácticas de seguridad documentadas en `MEJORES_PRACTICAS_SEGURIDAD.md`.

---

**Documentación generada**: 2025
**Versión API**: 1.0
**Spotify Web API Version**: v1
