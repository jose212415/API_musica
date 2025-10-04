# 🎵 Secure Music API - Sistema Seguro de Música

API RESTful segura con **integración real de Spotify**, enfoque en seguridad, autenticación JWT y mejores prácticas.

## 🚀 Características Principales

- ✅ **Integración con Spotify Web API** - Datos reales de millones de canciones
- ✅ **Autenticación JWT** con access y refresh tokens
- ✅ **Rate Limiting** para prevenir ataques de fuerza bruta
- ✅ **Validación estricta** de inputs con express-validator
- ✅ **Password hashing** con bcrypt
- ✅ **CORS** configurado de forma restrictiva
- ✅ **Helmet** para headers HTTP seguros
- ✅ **RBAC** (Control de acceso basado en roles)
- ✅ **Sanitización de datos** para prevenir inyecciones
- ✅ **Sistema de caché** para optimizar llamadas a Spotify
- ✅ **Interfaz web minimalista** para demostración

## 📋 Requisitos

- Node.js v14 o superior
- npm o yarn

## 🛠️ Instalación

1. Clonar el repositorio o extraer los archivos

2. Instalar dependencias:
```bash
npm install
```

3. Configurar variables de entorno:
```bash
cp .env.example .env
```

4. **IMPORTANTE**: Configurar credenciales de Spotify

   a. Ve a [Spotify for Developers](https://developer.spotify.com/dashboard)

   b. Crea una aplicación y obtén:
      - Client ID
      - Client Secret

   c. Edita `.env` y agrega las credenciales:
   ```env
   SPOTIFY_CLIENT_ID=tu_client_id_aqui
   SPOTIFY_CLIENT_SECRET=tu_client_secret_aqui
   ```

   📖 Ver guía completa en: [INTEGRACION_SPOTIFY.md](INTEGRACION_SPOTIFY.md)

## ▶️ Ejecutar la API

### Modo desarrollo (con nodemon):
```bash
npm run dev
```

### Modo producción:
```bash
npm start
```

La API estará disponible en: `http://localhost:3000`

## 🌐 Interfaz Web

Abrir en el navegador: `http://localhost:3000`

### Usuarios de prueba:

**Usuario normal:**
- Email: `user@music.com`
- Password: `User123!`

**Usuario administrador:**
- Email: `admin@music.com`
- Password: `Admin123!`

## 📚 Documentación de API

### Autenticación

#### Registro
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "miusuario",
  "email": "email@ejemplo.com",
  "password": "MiPassword123!"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@music.com",
  "password": "User123!"
}
```

Respuesta:
```json
{
  "message": "Inicio de sesión exitoso",
  "user": { "id": "...", "username": "...", "email": "...", "role": "user" },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Refrescar Token
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Logout
```http
POST /api/auth/logout
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Spotify (Datos Reales)

#### Buscar en Spotify
```http
GET /api/spotify/search?q=queen&type=track&limit=20
Authorization: Bearer {accessToken}
```

#### Recomendaciones por género
```http
GET /api/spotify/recommendations?genre=rock&limit=20
Authorization: Bearer {accessToken}
```

#### Información de track
```http
GET /api/spotify/track/{spotify_track_id}
Authorization: Bearer {accessToken}
```

#### Información de artista
```http
GET /api/spotify/artist/{spotify_artist_id}
Authorization: Bearer {accessToken}
```

#### Top tracks de artista
```http
GET /api/spotify/artist/{spotify_artist_id}/top-tracks
Authorization: Bearer {accessToken}
```

#### Categorías de Spotify
```http
GET /api/spotify/categories?limit=20
Authorization: Bearer {accessToken}
```

📖 **Documentación completa de Spotify**: [INTEGRACION_SPOTIFY.md](INTEGRACION_SPOTIFY.md)

### Canciones (Locales - Demo)

#### Listar canciones
```http
GET /api/songs
```

#### Crear canción (solo admin)
```http
POST /api/songs
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "title": "Bohemian Rhapsody",
  "artist": "Queen",
  "duration": 354,
  "genre": "Rock",
  "album": "A Night at the Opera"
}
```

### Playlists

#### Listar playlists (autenticado)
```http
GET /api/playlists
Authorization: Bearer {accessToken}
```

#### Crear playlist (autenticado)
```http
POST /api/playlists
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "name": "Mi Playlist",
  "description": "Mis canciones favoritas",
  "isPublic": false
}
```

#### Agregar canción a playlist
```http
POST /api/playlists/:id/songs/:songId
Authorization: Bearer {accessToken}
```

## 🔒 Características de Seguridad

### 1. JWT Authentication
- Access tokens de corta duración (1h)
- Refresh tokens de larga duración (7d)
- Verificación automática en cada request
- Rotación de tokens

### 2. Rate Limiting
- **Autenticación**: 5 intentos / 15 minutos
- **API General**: 100 requests / 15 minutos
- Previene ataques de fuerza bruta y DDoS

### 3. Validación de Inputs
- Validación estricta con express-validator
- Sanitización automática de datos
- Prevención de inyección SQL/NoSQL/XSS

### 4. Password Security
- Hash con bcrypt (10 salt rounds)
- Requisitos de complejidad:
  - Mínimo 8 caracteres
  - Mayúsculas y minúsculas
  - Números
  - Caracteres especiales

### 5. CORS Protection
- Origen restringido
- Métodos HTTP limitados
- Headers controlados

### 6. Helmet Headers
- Content Security Policy
- HSTS
- X-Frame-Options
- X-Content-Type-Options

### 7. RBAC (Role-Based Access Control)
- Roles: `user`, `admin`
- Permisos granulares por recurso

## 📊 Estructura del Proyecto

```
.
├── config/
│   └── db.js              # Simulación de base de datos
├── middleware/
│   ├── auth.js            # Autenticación JWT y RBAC
│   ├── validators.js      # Validadores de inputs
│   └── security.js        # Rate limiting y sanitización
├── models/
│   ├── User.js            # Modelo de usuario
│   ├── Song.js            # Modelo de canción
│   └── Playlist.js        # Modelo de playlist
├── routes/
│   ├── auth.js            # Rutas de autenticación
│   ├── songs.js           # Rutas de canciones
│   └── playlists.js       # Rutas de playlists
├── public/
│   ├── index.html         # Frontend
│   ├── styles.css         # Estilos
│   └── app.js             # Lógica del cliente
├── .env                   # Variables de entorno
├── server.js              # Servidor principal
├── package.json
└── MEJORES_PRACTICAS_SEGURIDAD.md  # Documentación de seguridad
```

## 🧪 Testing

### Probar autenticación:
```bash
# Registro
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@test.com","password":"Test123!"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@music.com","password":"User123!"}'
```

### Probar rate limiting:
```bash
# Ejecutar múltiples veces para activar el límite
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
done
```

## 📖 Mejores Prácticas

Ver el documento completo: [MEJORES_PRACTICAS_SEGURIDAD.md](MEJORES_PRACTICAS_SEGURIDAD.md)

### Resumen:
1. **Nunca** exponer secretos en el código
2. **Siempre** usar HTTPS en producción
3. **Validar** todos los inputs del usuario
4. **Hash** todas las contraseñas
5. **Limitar** requests con rate limiting
6. **Monitorear** logs de seguridad
7. **Actualizar** dependencias regularmente
8. **Implementar** RBAC para control de acceso

## 🚀 Despliegue en Producción

### Checklist:
- [ ] Configurar HTTPS/TLS
- [ ] Usar base de datos persistente (MongoDB, PostgreSQL)
- [ ] Configurar variables de entorno seguras
- [ ] Implementar logging robusto
- [ ] Configurar monitoreo y alertas
- [ ] Habilitar backups automáticos
- [ ] Configurar WAF (Web Application Firewall)
- [ ] Realizar auditoría de seguridad

## 🐛 Reportar Vulnerabilidades

Si encuentras una vulnerabilidad de seguridad, por favor repórtala de forma responsable.

## 📄 Licencia

ISC

## 👥 Autor

Proyecto desarrollado para demostración de seguridad en APIs RESTful.

---

**⚠️ NOTA**: Este proyecto está diseñado con fines educativos. Para producción, implementar todas las recomendaciones del documento de mejores prácticas.
