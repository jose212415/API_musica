# 🏗️ Arquitectura y Flujo de la API

## 📊 Diagrama de Arquitectura General

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENTE (Navegador)                          │
│                      http://localhost:3000                           │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             │ HTTP Requests
                             │ (JSON + JWT Token)
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    CAPA DE SEGURIDAD (Middleware)                    │
├─────────────────────────────────────────────────────────────────────┤
│  • Helmet (Headers seguros)                                          │
│  • CORS (Control de origen)                                          │
│  • Rate Limiting (100 req/15min)                                     │
│  • Input Sanitization                                                │
│  • Security Logger                                                   │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       RUTAS DE LA API                                │
├───────────────┬──────────────────┬────────────────┬─────────────────┤
│  /api/auth    │  /api/songs      │ /api/playlists │  /api/spotify   │
│               │                  │                │                 │
│  • register   │  • GET /         │  • GET /       │  • search       │
│  • login      │  • GET /:id      │  • POST /      │  • play/:id     │
│  • refresh    │  • POST /        │  • PUT /:id    │  • track/:id    │
│  • logout     │  • PUT /:id      │  • DELETE /:id │  • categories   │
│               │  • DELETE /:id   │  • POST /:id/  │  • recommend.   │
│               │  • POST /:id/play│    spotify/:id │                 │
└───────┬───────┴────────┬─────────┴────────┬───────┴────────┬────────┘
        │                │                  │                │
        ▼                ▼                  ▼                ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Auth         │ │ Songs        │ │ Playlists    │ │ Spotify      │
│ Middleware   │ │ Controller   │ │ Controller   │ │ Service      │
│              │ │              │ │              │ │              │
│ • JWT Verify │ │ • Validate   │ │ • Ownership  │ │ • API Cache  │
│ • Role Check │ │ • CRUD Ops   │ │ • Add/Remove │ │ • OAuth 2.0  │
└──────┬───────┘ └──────┬───────┘ └──────┬───────┘ └──────┬───────┘
       │                │                │                │
       ▼                ▼                ▼                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      MODELOS DE DATOS                                │
├──────────────────┬────────────────────┬──────────────────────────────┤
│  User Model      │  Song Model        │  Playlist Model              │
│                  │                    │                              │
│  • id (UUID)     │  • id (UUID)       │  • id (UUID)                 │
│  • email         │  • title           │  • name                      │
│  • password      │  • artist          │  • userId                    │
│    (bcrypt)      │  • duration        │  • songs[] (IDs)             │
│  • role          │  • genre           │  • isPublic                  │
│  • refreshTokens │  • album           │  • createdAt                 │
│                  │  • spotifyId       │  • updatedAt                 │
│                  │  • previewUrl      │                              │
└──────────────────┴────────────────────┴──────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   BASE DE DATOS EN MEMORIA                           │
│                    (Arrays en config/db.js)                          │
│                                                                       │
│  • users = []                                                        │
│  • songs = []                                                        │
│  • playlists = []                                                    │
│  • blacklistedTokens = Set()                                         │
└─────────────────────────────────────────────────────────────────────┘
                             │
                             │ (Para datos de Spotify)
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    API EXTERNA DE SPOTIFY                            │
│                  https://api.spotify.com/v1/                         │
│                                                                       │
│  • OAuth 2.0 Client Credentials Flow                                 │
│  • Cache de 5 minutos (node-cache)                                   │
│  • Rate limiting automático                                          │
└─────────────────────────────────────────────────────────────────────┘
```

## 🔄 Flujo de Autenticación (JWT)

```
┌─────────┐                                           ┌──────────┐
│ Cliente │                                           │ Servidor │
└────┬────┘                                           └────┬─────┘
     │                                                     │
     │  1. POST /api/auth/login                           │
     │     { email, password }                            │
     │────────────────────────────────────────────────────>│
     │                                                     │
     │                          2. Valida credenciales    │
     │                             (bcrypt.compare)        │
     │                                                     │
     │                          3. Genera tokens JWT      │
     │                             • accessToken (15min)  │
     │                             • refreshToken (7d)    │
     │                                                     │
     │  4. Responde con tokens                            │
     │<────────────────────────────────────────────────────│
     │     { accessToken, refreshToken, user }            │
     │                                                     │
     │  5. Guarda tokens en localStorage                  │
     │                                                     │
     │  6. Requests subsecuentes                          │
     │     Header: Authorization: Bearer <accessToken>    │
     │────────────────────────────────────────────────────>│
     │                                                     │
     │                          7. Verifica JWT           │
     │                             jwt.verify()            │
     │                                                     │
     │  8. Si token válido, procesa request              │
     │<────────────────────────────────────────────────────│
     │                                                     │
     │  9. Si token expiró, usa refreshToken              │
     │     POST /api/auth/refresh                         │
     │────────────────────────────────────────────────────>│
     │                                                     │
     │  10. Nuevo accessToken                             │
     │<────────────────────────────────────────────────────│
     │                                                     │
```

## 🎵 Flujo de Búsqueda y Reproducción de Música

```
┌─────────┐                  ┌──────────┐                ┌─────────────┐
│ Cliente │                  │ Servidor │                │   Spotify   │
└────┬────┘                  └────┬─────┘                └──────┬──────┘
     │                            │                             │
     │ 1. GET /api/spotify/search │                             │
     │    ?q=bohemian+rhapsody    │                             │
     │───────────────────────────>│                             │
     │                            │                             │
     │                            │ 2. Verifica JWT             │
     │                            │                             │
     │                            │ 3. Verifica cache           │
     │                            │    (node-cache 5min)        │
     │                            │                             │
     │                            │ 4. Si no hay cache,         │
     │                            │    obtiene token OAuth      │
     │                            │────────────────────────────>│
     │                            │                             │
     │                            │ 5. Access Token (OAuth)     │
     │                            │<────────────────────────────│
     │                            │                             │
     │                            │ 6. Busca en Spotify         │
     │                            │    GET /v1/search           │
     │                            │────────────────────────────>│
     │                            │                             │
     │                            │ 7. Resultados (JSON)        │
     │                            │<────────────────────────────│
     │                            │                             │
     │                            │ 8. Guarda en cache          │
     │                            │                             │
     │ 9. Responde con resultados │                             │
     │<───────────────────────────│                             │
     │                            │                             │
     │ 10. Renderiza canciones    │                             │
     │     con botones:           │                             │
     │     • ▶ Preview (30s)      │                             │
     │     • + Playlist           │                             │
     │     • 🎵 Spotify           │                             │
     │                            │                             │
```

## 🎧 Flujo de Reproducción de Preview

```
┌─────────┐                  ┌──────────┐                ┌─────────────┐
│ Cliente │                  │ Servidor │                │   Spotify   │
└────┬────┘                  └────┬─────┘                └──────┬──────┘
     │                            │                             │
     │ 1. Click en "▶ Preview"    │                             │
     │    playPreview(url)        │                             │
     │                            │                             │
     │ 2. GET /api/spotify/       │                             │
     │    play/:spotifyId         │                             │
     │───────────────────────────>│                             │
     │                            │                             │
     │                            │ 3. Obtiene info del track   │
     │                            │────────────────────────────>│
     │                            │                             │
     │                            │ 4. Track info + preview_url │
     │                            │<────────────────────────────│
     │                            │                             │
     │ 5. Responde con URL        │                             │
     │<───────────────────────────│                             │
     │    { preview_url, name,    │                             │
     │      artist, duration }    │                             │
     │                            │                             │
     │ 6. Crea elemento Audio     │                             │
     │    new Audio(preview_url)  │                             │
     │                            │                             │
     │ 7. Muestra reproductor     │                             │
     │    en parte inferior       │                             │
     │                            │                             │
     │ 8. Reproduce 30 segundos   │                             │
     │    desde CDN de Spotify────────────────────────────────>│
     │                            │    (MP3 directo)            │
     │                            │                             │
     │ 9. Audio streaming         │                             │
     │<────────────────────────────────────────────────────────│
     │                            │                             │
```

## 💾 Flujo de Agregar Canción a Playlist

```
┌─────────┐                  ┌──────────┐                ┌─────────────┐
│ Cliente │                  │ Servidor │                │   Spotify   │
└────┬────┘                  └────┬─────┘                └──────┬──────┘
     │                            │                             │
     │ 1. Click "+ Playlist"      │                             │
     │    addToPlaylist(id)       │                             │
     │                            │                             │
     │ 2. GET /api/playlists      │                             │
     │    (Cargar playlists)      │                             │
     │───────────────────────────>│                             │
     │                            │                             │
     │ 3. Lista de playlists      │                             │
     │<───────────────────────────│                             │
     │                            │                             │
     │ 4. Usuario selecciona      │                             │
     │    playlist (prompt)       │                             │
     │                            │                             │
     │ 5. POST /api/playlists/    │                             │
     │    :playlistId/spotify/    │                             │
     │    :spotifyId              │                             │
     │───────────────────────────>│                             │
     │                            │                             │
     │                            │ 6. Verifica ownership       │
     │                            │    (playlist.userId ===     │
     │                            │     currentUser.id)         │
     │                            │                             │
     │                            │ 7. Obtiene info de Spotify  │
     │                            │────────────────────────────>│
     │                            │                             │
     │                            │ 8. Track completo           │
     │                            │<────────────────────────────│
     │                            │                             │
     │                            │ 9. Verifica si canción      │
     │                            │    ya existe en BD local    │
     │                            │    (by spotifyId)           │
     │                            │                             │
     │                            │ 10. Si no existe, crea      │
     │                            │     nuevo Song model        │
     │                            │     con datos de Spotify    │
     │                            │                             │
     │                            │ 11. Agrega song.id a        │
     │                            │     playlist.songs[]        │
     │                            │                             │
     │                            │ 12. Actualiza playlist      │
     │                            │     timestamp               │
     │                            │                             │
     │ 13. Confirmación           │                             │
     │<───────────────────────────│                             │
     │     { message, playlist,   │                             │
     │       song }               │                             │
     │                            │                             │
     │ 14. Muestra alert() y      │                             │
     │     actualiza UI           │                             │
     │                            │                             │
```

## 🔒 Capas de Seguridad

```
┌─────────────────────────────────────────────────────────────┐
│                    REQUEST DEL CLIENTE                       │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │   1. HELMET            │
              │   Headers seguros:     │
              │   • CSP                │
              │   • HSTS               │
              │   • X-Frame-Options    │
              └────────┬───────────────┘
                       │
                       ▼
              ┌────────────────────────┐
              │   2. CORS              │
              │   Valida origen:       │
              │   • localhost:3000     │
              │   • Producción         │
              └────────┬───────────────┘
                       │
                       ▼
              ┌────────────────────────┐
              │   3. RATE LIMITING     │
              │   100 req / 15 min     │
              │   por IP               │
              └────────┬───────────────┘
                       │
                       ▼
              ┌────────────────────────┐
              │   4. INPUT VALIDATION  │
              │   express-validator    │
              │   • SQL Injection      │
              │   • XSS                │
              └────────┬───────────────┘
                       │
                       ▼
              ┌────────────────────────┐
              │   5. SANITIZATION      │
              │   Limpia inputs        │
              └────────┬───────────────┘
                       │
                       ▼
              ┌────────────────────────┐
              │   6. JWT AUTH          │
              │   Verifica token       │
              │   • Firma              │
              │   • Expiración         │
              │   • Blacklist          │
              └────────┬───────────────┘
                       │
                       ▼
              ┌────────────────────────┐
              │   7. RBAC              │
              │   Role-Based Access:   │
              │   • user               │
              │   • admin              │
              └────────┬───────────────┘
                       │
                       ▼
              ┌────────────────────────┐
              │   8. BUSINESS LOGIC    │
              │   Controller           │
              └────────────────────────┘
```

## 📈 Caché de Spotify

```
Request → ┌─────────────────┐
          │ Verifica Cache  │
          │ (node-cache)    │
          └────────┬────────┘
                   │
         ┌─────────┴─────────┐
         │                   │
    ¿En cache?          ¿Expiró?
         │                   │
     SI  │              NO   │  (< 5 min)
         │                   │
         ▼                   ▼
  ┌─────────────┐    ┌─────────────┐
  │ Retorna     │    │ Fetch de    │
  │ desde cache │    │ Spotify API │
  └─────────────┘    └──────┬──────┘
                            │
                            ▼
                     ┌─────────────┐
                     │ Guarda en   │
                     │ cache (5min)│
                     └──────┬──────┘
                            │
                            ▼
                     ┌─────────────┐
                     │ Retorna     │
                     │ resultado   │
                     └─────────────┘
```

## 🎯 Resumen de Endpoints

### Autenticación
- `POST /api/auth/register` - Registrar usuario
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/refresh` - Refrescar token
- `POST /api/auth/logout` - Cerrar sesión

### Canciones
- `GET /api/songs` - Listar canciones
- `GET /api/songs/:id` - Obtener canción
- `POST /api/songs` - Crear canción (admin)
- `POST /api/songs/:id/play` - Reproducir canción

### Playlists
- `GET /api/playlists` - Listar playlists
- `POST /api/playlists` - Crear playlist
- `POST /api/playlists/:id/songs/:songId` - Agregar canción local
- `POST /api/playlists/:id/spotify/:spotifyId` - Agregar canción de Spotify ⭐
- `DELETE /api/playlists/:id/songs/:songId` - Remover canción

### Spotify
- `GET /api/spotify/search` - Buscar en Spotify
- `GET /api/spotify/play/:id` - Obtener preview ⭐
- `GET /api/spotify/track/:id` - Info de track
- `GET /api/spotify/recommendations` - Recomendaciones
- `GET /api/spotify/categories` - Categorías

⭐ = Nuevos endpoints implementados
