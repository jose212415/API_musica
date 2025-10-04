require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const { apiLimiter, sanitizeInput, securityLogger } = require('./middleware/security');

// Importar rutas
const authRoutes = require('./routes/auth');
const songsRoutes = require('./routes/songs');
const playlistsRoutes = require('./routes/playlists');
const spotifyRoutes = require('./routes/spotify');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// MIDDLEWARES DE SEGURIDAD
// ============================================

// Helmet: Configura headers HTTP seguros
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// CORS: Configuración restrictiva
const corsOptions = {
  origin: process.env.NODE_ENV === 'production'
    ? ['https://tu-dominio.com'] // Cambiar en producción
    : ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));

// Rate limiting global
app.use(apiLimiter);

// Parsear JSON con límite de tamaño
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Sanitización de inputs
app.use(sanitizeInput);

// Logging de seguridad
app.use(securityLogger);

// ============================================
// SERVIR ARCHIVOS ESTÁTICOS (Frontend)
// ============================================
app.use(express.static(path.join(__dirname, 'public')));

// ============================================
// RUTAS DE LA API
// ============================================
app.use('/api/auth', authRoutes);
app.use('/api/songs', songsRoutes);
app.use('/api/playlists', playlistsRoutes);
app.use('/api/spotify', spotifyRoutes);

// Endpoint de salud
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// Documentación de API
app.get('/api', (req, res) => {
  res.json({
    message: 'Secure Music API - Similar a Spotify',
    version: '1.0.0',
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Registrar nuevo usuario',
        'POST /api/auth/login': 'Iniciar sesión',
        'POST /api/auth/refresh': 'Refrescar access token',
        'POST /api/auth/logout': 'Cerrar sesión'
      },
      songs: {
        'GET /api/songs': 'Listar canciones (público)',
        'GET /api/songs/:id': 'Obtener canción (público)',
        'POST /api/songs': 'Crear canción (admin)',
        'PUT /api/songs/:id': 'Actualizar canción (admin)',
        'DELETE /api/songs/:id': 'Eliminar canción (admin)',
        'POST /api/songs/:id/play': 'Reproducir canción (autenticado)'
      },
      playlists: {
        'GET /api/playlists': 'Listar playlists (autenticado)',
        'GET /api/playlists/:id': 'Obtener playlist (autenticado)',
        'POST /api/playlists': 'Crear playlist (autenticado)',
        'PUT /api/playlists/:id': 'Actualizar playlist (propietario)',
        'DELETE /api/playlists/:id': 'Eliminar playlist (propietario)',
        'POST /api/playlists/:id/songs/:songId': 'Agregar canción a playlist',
        'DELETE /api/playlists/:id/songs/:songId': 'Remover canción de playlist'
      },
      spotify: {
        'GET /api/spotify/search': 'Buscar en Spotify (autenticado)',
        'GET /api/spotify/recommendations': 'Recomendaciones por género (autenticado)',
        'GET /api/spotify/track/:id': 'Información de track (autenticado)',
        'GET /api/spotify/artist/:id': 'Información de artista (autenticado)',
        'GET /api/spotify/artist/:id/top-tracks': 'Top tracks de artista (autenticado)',
        'GET /api/spotify/categories': 'Categorías de Spotify (autenticado)',
        'GET /api/spotify/browse/:categoryId': 'Playlists por categoría (autenticado)'
      }
    },
    security_features: [
      'JWT Authentication',
      'Rate Limiting',
      'Input Validation & Sanitization',
      'CORS Protection',
      'Helmet Security Headers',
      'Password Hashing (bcrypt)',
      'Role-Based Access Control',
      'Refresh Token Rotation',
      'Spotify API Integration with Credentials Protection',
      'Response Caching (node-cache)'
    ]
  });
});

// Ruta para servir el frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================
// MANEJO DE ERRORES
// ============================================

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint no encontrado',
    code: 'NOT_FOUND',
    path: req.path
  });
});

// Manejo global de errores
app.use((err, req, res, next) => {
  console.error('Error no manejado:', err);

  // No exponer detalles del error en producción
  const errorResponse = {
    error: process.env.NODE_ENV === 'production'
      ? 'Error interno del servidor'
      : err.message,
    code: 'INTERNAL_ERROR'
  };

  if (process.env.NODE_ENV !== 'production') {
    errorResponse.stack = err.stack;
  }

  res.status(err.status || 500).json(errorResponse);
});

// ============================================
// INICIALIZACIÓN DEL SERVIDOR
// ============================================

// Datos de ejemplo para testing
const initializeData = () => {
  const User = require('./models/User');
  const Song = require('./models/Song');
  const { users, songs } = require('./config/db');

  // Crear usuario admin
  const createAdmin = async () => {
    const admin = new User('admin@music.com', 'Admin123!', 'admin', 'admin');
    await admin.setPassword('Admin123!');
    users.push(admin);
    console.log('✓ Usuario admin creado: admin@music.com / Admin123!');
  };

  // Crear usuario normal
  const createUser = async () => {
    const user = new User('user@music.com', 'User123!', 'usuario');
    await user.setPassword('User123!');
    users.push(user);
    console.log('✓ Usuario normal creado: user@music.com / User123!');
  };

  // Crear canciones de ejemplo
  const song1 = new Song('Bohemian Rhapsody', 'Queen', 354, 'Rock', 'A Night at the Opera');
  const song2 = new Song('Shape of You', 'Ed Sheeran', 233, 'Pop', 'Divide');
  const song3 = new Song('Stairway to Heaven', 'Led Zeppelin', 482, 'Rock', 'Led Zeppelin IV');
  const song4 = new Song('Blinding Lights', 'The Weeknd', 200, 'Pop', 'After Hours');
  const song5 = new Song('Hotel California', 'Eagles', 391, 'Rock', 'Hotel California');

  songs.push(song1, song2, song3, song4, song5);
  console.log('✓ Canciones de ejemplo creadas');

  Promise.all([createAdmin(), createUser()]).then(() => {
    console.log('\n✓ Datos de ejemplo inicializados correctamente');
  });
};

app.listen(PORT, () => {
  console.log('==========================================');
  console.log('  SECURE MUSIC API - Similar a Spotify');
  console.log('==========================================');
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
  console.log(`Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log(`API Docs: http://localhost:${PORT}/api`);
  console.log('==========================================\n');

  initializeData();
});

module.exports = app;
