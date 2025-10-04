# 🎵 Instrucciones de Uso - Music API con Spotify

## 🚀 Cómo Ejecutar el Proyecto

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Ejecutar el servidor:**
   ```bash
   npm start
   ```
   O para desarrollo con auto-reload:
   ```bash
   npm run dev
   ```

3. **Abrir en el navegador:**
   ```
   http://localhost:3000
   ```

## 🎧 Cómo Reproducir Música y Guardar en Playlists

### Paso 1: Iniciar Sesión

Usa las credenciales de prueba:
- **Usuario:** `user@music.com` / **Contraseña:** `User123!`
- **Admin:** `admin@music.com` / **Contraseña:** `Admin123!`

### Paso 2: Buscar Canciones

1. En la sección "🎵 Canciones desde Spotify"
2. Escribe el nombre de una canción o artista (ej: "Queen", "Bohemian Rhapsody")
3. Haz clic en "Buscar en Spotify"

### Paso 3: Reproducir Música

Cada canción tiene 3 botones:

- **▶ Preview (30s)**: Reproduce un preview de 30 segundos directamente en la app
  - Se abrirá un reproductor en la parte inferior de la página
  - Puedes controlar el volumen y detener la reproducción

- **+ Playlist**: Agrega la canción a una de tus playlists
  - Te preguntará a qué playlist agregarla
  - Si no tienes playlists, te permitirá crear una

- **🎵 Spotify**: Abre la canción completa en Spotify

### Paso 4: Crear una Playlist

1. Ve a la sección "📋 Mis Playlists"
2. Haz clic en "Crear Playlist"
3. Completa:
   - Nombre de la playlist
   - Descripción (opcional)
   - Marcar como pública (opcional)
4. Haz clic en "Crear"

### Paso 5: Agregar Canciones a Playlists

1. Busca una canción en Spotify
2. Haz clic en el botón **"+ Playlist"**
3. Selecciona el número de la playlist donde quieres agregarla
4. ¡Listo! La canción se guardará en tu playlist

## 📱 Funcionalidades del Reproductor

El reproductor de audio aparece en la parte inferior cuando reproduces una canción:

- **Nombre de la canción** y artista
- **Tiempo transcurrido** / Tiempo total
- **Botón de Stop** (⏹) para detener la reproducción
- **Control de volumen** (🔊)

## 🔧 Endpoints de la API

### Reproducir una canción:
```
GET /api/spotify/play/:spotifyId
```

### Agregar canción de Spotify a playlist:
```
POST /api/playlists/:playlistId/spotify/:spotifyId
```

## 📝 Notas Importantes

1. **Previews de 30 segundos**: Spotify solo proporciona previews de 30 segundos a través de su API. Para escuchar la canción completa, usa el botón "🎵 Spotify" que abre la canción en la aplicación de Spotify.

2. **No todas las canciones tienen preview**: Algunas canciones pueden no tener preview disponible. En ese caso, verás "Sin preview" en lugar del botón de reproducción.

3. **Autenticación requerida**: Necesitas estar autenticado para buscar canciones y agregar a playlists.

## 🎯 Flujo Completo de Ejemplo

1. Inicia sesión con `user@music.com` / `User123!`
2. Crea una playlist llamada "Mi Rock Favorito"
3. Busca "Bohemian Rhapsody"
4. Haz clic en "▶ Preview (30s)" para escuchar
5. Haz clic en "+ Playlist" para agregarla
6. Selecciona tu playlist "Mi Rock Favorito"
7. ¡Listo! Ahora la canción está en tu playlist

## 🔐 Seguridad

- Todas las credenciales de Spotify están protegidas en el backend
- El cliente nunca tiene acceso directo a las API keys
- Se usa JWT para autenticación
- Rate limiting para prevenir abuso

## 🎬 Visualizador de Flujo de Seguridad

### Nueva Funcionalidad Interactiva

Hemos agregado un **visualizador animado** que muestra cómo funcionan las capas de seguridad:

1. **Accede al visualizador:**
   - Haz click en el botón "🔒 Ver Flujo de Seguridad" en la página principal
   - O visita directamente: `http://localhost:3000/flow-visualizer.html`

2. **Simula diferentes peticiones:**
   - **🔍 Búsqueda en Spotify**: Muestra cómo una búsqueda atraviesa todas las capas
   - **🔐 Login**: Visualiza el proceso de autenticación
   - **📋 Crear Playlist**: Observa la creación de una playlist con permisos

3. **Observa las capas de seguridad:**
   - 🌐 Cliente (Navegador)
   - 🛡️ Helmet - Headers de Seguridad
   - 🌍 CORS - Control de Origen
   - ⏱️ Rate Limiting
   - 🧹 Input Sanitization
   - 🔑 JWT Authentication
   - 👮 RBAC - Control de Acceso
   - ⚙️ Business Logic
   - ✅ Respuesta al Cliente

4. **Características de la visualización:**
   - Animación en tiempo real (1 segundo por capa)
   - Barra de progreso
   - Estadísticas de tiempo y seguridad
   - Detalles técnicos de cada capa
   - Efecto de confetti al completar exitosamente
   - Atajos de teclado: 1, 2, 3 para simular diferentes flujos, R para reiniciar

Esta herramienta es perfecta para:
- Entender cómo funciona la seguridad de la API
- Demos y presentaciones
- Aprendizaje de arquitecturas seguras
- Debugging visual del flujo de peticiones
