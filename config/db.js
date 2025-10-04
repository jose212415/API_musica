// Simulación de base de datos en memoria (para producción usar MongoDB, PostgreSQL, etc.)
const users = [];
const songs = [];
const playlists = [];
const refreshTokens = new Set();

module.exports = {
  users,
  songs,
  playlists,
  refreshTokens
};
