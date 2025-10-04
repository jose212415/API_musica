// Estado de la aplicación
let accessToken = localStorage.getItem('accessToken');
let refreshToken = localStorage.getItem('refreshToken');
let currentUser = null;

// API Base URL
const API_URL = '/api';

// ============================================
// UTILIDADES
// ============================================

const showResponse = (data) => {
    const responseDisplay = document.getElementById('response-display');
    responseDisplay.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
};

const showError = (message) => {
    showResponse({ error: message });
};

const updateAuthStatus = () => {
    const userInfo = document.getElementById('user-info');
    const logoutBtn = document.getElementById('logout-btn');
    const authSection = document.getElementById('auth-section');
    const playlistsSection = document.getElementById('playlists-section');
    const adminSection = document.getElementById('admin-section');

    if (currentUser) {
        userInfo.textContent = `Conectado como: ${currentUser.username} (${currentUser.role})`;
        logoutBtn.style.display = 'inline-block';
        authSection.style.display = 'none';
        playlistsSection.style.display = 'block';

        if (currentUser.role === 'admin') {
            adminSection.style.display = 'block';
        }
    } else {
        userInfo.textContent = 'No autenticado';
        logoutBtn.style.display = 'none';
        authSection.style.display = 'block';
        playlistsSection.style.display = 'none';
        adminSection.style.display = 'none';
    }
};

// ============================================
// API CALLS
// ============================================

const apiCall = async (endpoint, options = {}) => {
    try {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (accessToken && !options.noAuth) {
            headers['Authorization'] = `Bearer ${accessToken}`;
        }

        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json();

        // Si el token expiró, intentar refrescar
        if (response.status === 401 && data.code === 'TOKEN_EXPIRED' && refreshToken) {
            const newToken = await refreshAccessToken();
            if (newToken) {
                // Reintentar la solicitud original
                headers['Authorization'] = `Bearer ${newToken}`;
                const retryResponse = await fetch(`${API_URL}${endpoint}`, {
                    ...options,
                    headers
                });
                return await retryResponse.json();
            }
        }

        if (!response.ok) {
            throw new Error(data.error || 'Error en la solicitud');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

const refreshAccessToken = async () => {
    try {
        const response = await fetch(`${API_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken })
        });

        const data = await response.json();

        if (response.ok) {
            accessToken = data.accessToken;
            localStorage.setItem('accessToken', accessToken);
            return accessToken;
        } else {
            // Refresh token inválido, cerrar sesión
            logout();
            return null;
        }
    } catch (error) {
        console.error('Error al refrescar token:', error);
        logout();
        return null;
    }
};

// ============================================
// AUTENTICACIÓN
// ============================================

const login = async (email, password) => {
    try {
        const data = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
            noAuth: true
        });

        accessToken = data.accessToken;
        refreshToken = data.refreshToken;
        currentUser = data.user;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);

        showResponse(data);
        updateAuthStatus();
        loadSongs();
        loadPlaylists();

        return data;
    } catch (error) {
        showError(error.message);
        throw error;
    }
};

const register = async (username, email, password) => {
    try {
        const data = await apiCall('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password }),
            noAuth: true
        });

        accessToken = data.accessToken;
        refreshToken = data.refreshToken;
        currentUser = data.user;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);

        showResponse(data);
        updateAuthStatus();
        loadSongs();
        loadPlaylists();

        return data;
    } catch (error) {
        showError(error.message);
        throw error;
    }
};

const logout = async () => {
    try {
        if (refreshToken) {
            await apiCall('/auth/logout', {
                method: 'POST',
                body: JSON.stringify({ refreshToken }),
                noAuth: true
            });
        }
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    } finally {
        accessToken = null;
        refreshToken = null;
        currentUser = null;

        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');

        updateAuthStatus();
        showResponse({ message: 'Sesión cerrada exitosamente' });
    }
};

// ============================================
// CANCIONES SPOTIFY
// ============================================

const searchSpotify = async (query) => {
    if (!currentUser) {
        showError('Debes iniciar sesión para buscar en Spotify');
        return;
    }

    try {
        const data = await apiCall(`/spotify/search?q=${encodeURIComponent(query)}&type=track&limit=20`);

        const songsList = document.getElementById('songs-list');
        songsList.innerHTML = '';

        if (!data.results.tracks || data.results.tracks.items.length === 0) {
            songsList.innerHTML = '<p style="color: var(--text-secondary);">No se encontraron resultados</p>';
            return;
        }

        data.results.tracks.items.forEach(track => {
            const songItem = document.createElement('div');
            songItem.className = 'song-item';

            const albumArt = track.album.images && track.album.images.length > 0
                ? track.album.images[track.album.images.length - 1].url
                : '';

            const duration = Math.floor(track.duration_ms / 1000);
            const minutes = Math.floor(duration / 60);
            const seconds = (duration % 60).toString().padStart(2, '0');

            songItem.innerHTML = `
                ${albumArt ? `<img src="${albumArt}" alt="${track.name}" class="album-art">` : ''}
                <div class="song-info">
                    <h3>${track.name}</h3>
                    <p>${track.artists.map(a => a.name).join(', ')} • ${track.album.name}</p>
                    <p style="font-size: 0.8rem;">⏱ ${minutes}:${seconds} • Popularidad: ${track.popularity}/100</p>
                </div>
                <div class="song-actions">
                    ${track.preview_url ? `
                        <button class="play-btn" onclick="playPreview('${track.preview_url}', '${track.name.replace(/'/g, "\\'")}', '${track.artists.map(a => a.name).join(', ').replace(/'/g, "\\'")}')">▶ Preview (30s)</button>
                    ` : '<span style="color: #999;">Sin preview</span>'}
                    <button class="add-btn" onclick="addToPlaylist('${track.id}')">+ Playlist</button>
                    <button class="spotify-btn" onclick="window.open('${track.external_urls.spotify}', '_blank')">🎵 Spotify</button>
                </div>
            `;
            songsList.appendChild(songItem);
        });

        showResponse(data);
    } catch (error) {
        document.getElementById('songs-list').innerHTML = '<p style="color: var(--error);">Error: ' + error.message + '</p>';
        showError(error.message);
    }
};

const loadRecommendations = async (genre = 'pop') => {
    if (!currentUser) {
        showError('Debes iniciar sesión para obtener recomendaciones');
        return;
    }

    try {
        const data = await apiCall(`/spotify/recommendations?genre=${encodeURIComponent(genre)}&limit=20`);

        const recList = document.getElementById('recommendations-list');
        recList.innerHTML = '';

        if (!data.recommendations || data.recommendations.length === 0) {
            recList.innerHTML = '<p style="color: var(--text-secondary);">No se encontraron recomendaciones</p>';
            return;
        }

        data.recommendations.forEach(track => {
            const songItem = document.createElement('div');
            songItem.className = 'song-item';

            const albumArt = track.album.images && track.album.images.length > 0
                ? track.album.images[track.album.images.length - 1].url
                : '';

            const duration = Math.floor(track.duration_ms / 1000);
            const minutes = Math.floor(duration / 60);
            const seconds = (duration % 60).toString().padStart(2, '0');

            songItem.innerHTML = `
                ${albumArt ? `<img src="${albumArt}" alt="${track.name}" class="album-art">` : ''}
                <div class="song-info">
                    <h3>${track.name}</h3>
                    <p>${track.artists.map(a => a.name).join(', ')} • ${track.album.name}</p>
                    <p style="font-size: 0.8rem;">⏱ ${minutes}:${seconds} • Popularidad: ${track.popularity}/100</p>
                </div>
                <div class="song-actions">
                    ${track.preview_url ? `
                        <button class="play-btn" onclick="playPreview('${track.preview_url}', '${track.name.replace(/'/g, "\\'")}', '${track.artists.map(a => a.name).join(', ').replace(/'/g, "\\'")}')">▶ Preview (30s)</button>
                    ` : '<span style="color: #999;">Sin preview</span>'}
                    <button class="add-btn" onclick="addToPlaylist('${track.id}')">+ Playlist</button>
                    <button class="spotify-btn" onclick="window.open('${track.external_urls.spotify}', '_blank')">🎵 Spotify</button>
                </div>
            `;
            recList.appendChild(songItem);
        });

        showResponse(data);
    } catch (error) {
        document.getElementById('recommendations-list').innerHTML = '<p style="color: var(--error);">Error: ' + error.message + '</p>';
        showError(error.message);
    }
};

const loadCategories = async () => {
    if (!currentUser) return;

    try {
        const data = await apiCall('/spotify/categories?limit=20');

        const catList = document.getElementById('categories-list');
        catList.innerHTML = '';

        if (!data.categories || data.categories.length === 0) {
            catList.innerHTML = '<p style="color: var(--text-secondary);">No se encontraron categorías</p>';
            return;
        }

        data.categories.forEach(cat => {
            const catItem = document.createElement('div');
            catItem.className = 'category-item';

            catItem.innerHTML = `
                <h4>${cat.name}</h4>
            `;
            catList.appendChild(catItem);
        });

        showResponse(data);
    } catch (error) {
        document.getElementById('categories-list').innerHTML = '<p style="color: var(--error);">Error: ' + error.message + '</p>';
        showError(error.message);
    }
};

const loadSongs = () => {
    // Placeholder - ahora se usa searchSpotify
};

// ============================================
// REPRODUCTOR DE AUDIO
// ============================================

let currentAudio = null;

const updatePlayerUI = (trackName, artistName, currentTime = 0, duration = 30) => {
    const player = document.getElementById('audio-player');
    const trackEl = document.getElementById('player-track');
    const artistEl = document.getElementById('player-artist');
    const timeEl = document.getElementById('player-time');

    player.style.display = 'flex';
    trackEl.textContent = trackName;
    artistEl.textContent = artistName;

    const currentMin = Math.floor(currentTime);
    const currentSec = Math.floor((currentTime % 1) * 60);
    const durationMin = Math.floor(duration);
    const durationSec = Math.floor((duration % 1) * 60);

    timeEl.textContent = `${currentMin}:${currentSec.toString().padStart(2, '0')} / ${durationMin}:${durationSec.toString().padStart(2, '0')}`;
};

const playPreview = (previewUrl, trackName, artistName) => {
    // Detener audio anterior si existe
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }

    // Crear nuevo audio
    currentAudio = new Audio(previewUrl);
    currentAudio.volume = 0.5;

    // Actualizar UI
    updatePlayerUI(trackName, artistName);

    currentAudio.play().then(() => {
        showResponse({
            message: 'Reproduciendo preview',
            track: trackName,
            artist: artistName,
            duration: '30 segundos'
        });
    }).catch(error => {
        showError('Error al reproducir: ' + error.message);
    });

    // Actualizar tiempo
    currentAudio.ontimeupdate = () => {
        updatePlayerUI(trackName, artistName, currentAudio.currentTime, 30);
    };

    currentAudio.onended = () => {
        showResponse({
            message: 'Preview finalizado',
            track: trackName
        });
        document.getElementById('audio-player').style.display = 'none';
    };
};

// ============================================
// AGREGAR A PLAYLIST
// ============================================

const addToPlaylist = async (spotifyId) => {
    if (!currentUser) {
        showError('Debes iniciar sesión');
        return;
    }

    try {
        // Cargar playlists del usuario
        const playlistsData = await apiCall('/playlists');

        if (!playlistsData.playlists || playlistsData.playlists.length === 0) {
            if (confirm('No tienes playlists. ¿Deseas crear una?')) {
                document.getElementById('playlist-modal').style.display = 'block';
            }
            return;
        }

        // Mostrar selector de playlist
        const playlistNames = playlistsData.playlists.map((p, i) => `${i + 1}. ${p.name}`).join('\n');
        const selection = prompt(`Selecciona una playlist (número):\n\n${playlistNames}`);

        if (!selection) return;

        const index = parseInt(selection) - 1;
        if (index < 0 || index >= playlistsData.playlists.length) {
            showError('Selección inválida');
            return;
        }

        const selectedPlaylist = playlistsData.playlists[index];

        // Agregar canción a playlist
        const result = await apiCall(`/playlists/${selectedPlaylist.id}/spotify/${spotifyId}`, {
            method: 'POST'
        });

        showResponse(result);
        alert(`✓ Canción agregada a "${selectedPlaylist.name}"`);
        loadPlaylists();
    } catch (error) {
        showError(error.message);
    }
};

const createSong = async (title, artist, duration, genre, album) => {
    try {
        const data = await apiCall('/songs', {
            method: 'POST',
            body: JSON.stringify({ title, artist, duration, genre, album })
        });

        showResponse(data);
        loadSongs();
        return data;
    } catch (error) {
        showError(error.message);
        throw error;
    }
};

// ============================================
// PLAYLISTS
// ============================================

const loadPlaylists = async () => {
    try {
        const data = await apiCall('/playlists');

        const playlistsList = document.getElementById('playlists-list');
        playlistsList.innerHTML = '';

        if (data.playlists.length === 0) {
            playlistsList.innerHTML = '<p style="color: var(--text-secondary);">No tienes playlists</p>';
            return;
        }

        data.playlists.forEach(playlist => {
            const playlistItem = document.createElement('div');
            playlistItem.className = 'playlist-item';
            playlistItem.innerHTML = `
                <h3>${playlist.name}</h3>
                <p>${playlist.description || 'Sin descripción'}</p>
                <p>${playlist.songCount} canciones • ${playlist.isPublic ? 'Pública' : 'Privada'}</p>
            `;
            playlistItem.onclick = () => viewPlaylist(playlist.id);
            playlistsList.appendChild(playlistItem);
        });
    } catch (error) {
        showError(error.message);
    }
};

const createPlaylist = async (name, description, isPublic) => {
    try {
        const data = await apiCall('/playlists', {
            method: 'POST',
            body: JSON.stringify({ name, description, isPublic })
        });

        showResponse(data);
        loadPlaylists();
        return data;
    } catch (error) {
        showError(error.message);
        throw error;
    }
};

const viewPlaylist = async (playlistId) => {
    try {
        const data = await apiCall(`/playlists/${playlistId}`);
        showResponse(data);
    } catch (error) {
        showError(error.message);
    }
};

const showAddToPlaylist = (songId) => {
    alert(`Funcionalidad: Agregar canción ${songId} a playlist\nImplementa un selector de playlists aquí`);
};

// ============================================
// EVENT LISTENERS
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;

            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(tabName).classList.add('active');
        });
    });

    // Login Form
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        await login(email, password);
    });

    // Register Form
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        await register(username, email, password);
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', logout);

    // Tabs de canciones (Búsqueda, Recomendaciones, Categorías)
    document.querySelectorAll('[data-tab-songs]').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tabSongs;

            document.querySelectorAll('[data-tab-songs]').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content-songs').forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(`${tabName}-results`).classList.add('active');

            // Cargar categorías automáticamente
            if (tabName === 'categories' && currentUser) {
                loadCategories();
            }
        });
    });

    // Search Spotify
    document.getElementById('search-btn').addEventListener('click', () => {
        const search = document.getElementById('search-input').value;
        if (search.trim()) {
            searchSpotify(search);
        }
    });

    document.getElementById('search-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const search = e.target.value;
            if (search.trim()) {
                searchSpotify(search);
            }
        }
    });

    // Get Recommendations
    document.getElementById('get-recommendations-btn').addEventListener('click', () => {
        const genre = document.getElementById('genre-select').value;
        loadRecommendations(genre);
    });

    // Create Song Form
    document.getElementById('create-song-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('song-title').value;
        const artist = document.getElementById('song-artist').value;
        const duration = parseInt(document.getElementById('song-duration').value);
        const genre = document.getElementById('song-genre').value;
        const album = document.getElementById('song-album').value;

        await createSong(title, artist, duration, genre, album);
        e.target.reset();
    });

    // Create Playlist Modal
    const modal = document.getElementById('playlist-modal');
    const createBtn = document.getElementById('create-playlist-btn');
    const closeBtn = document.querySelector('.close');

    createBtn.addEventListener('click', () => {
        modal.style.display = 'block';
    });

    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });

    // Playlist Form
    document.getElementById('playlist-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('playlist-name').value;
        const description = document.getElementById('playlist-description').value;
        const isPublic = document.getElementById('playlist-public').checked;

        await createPlaylist(name, description, isPublic);
        modal.style.display = 'none';
        e.target.reset();
    });

    // Player Controls
    document.getElementById('player-stop').addEventListener('click', () => {
        if (currentAudio) {
            currentAudio.pause();
            currentAudio = null;
            document.getElementById('audio-player').style.display = 'none';
        }
    });

    document.getElementById('volume-slider').addEventListener('input', (e) => {
        if (currentAudio) {
            currentAudio.volume = e.target.value / 100;
        }
    });

    // Cargar datos iniciales
    updateAuthStatus();

    // Verificar si hay sesión activa
    if (accessToken) {
        // Verificar token al cargar la página
        apiCall('/playlists').then(data => {
            // Token válido, cargar información del usuario
            loadPlaylists();
        }).catch(() => {
            // Token inválido
            logout();
        });
    }
});
