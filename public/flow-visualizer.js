// Configuración de flujos por tipo de petición
const flowConfigs = {
    search: {
        method: 'GET',
        endpoint: '/api/spotify/search?q=Queen',
        body: '{ query: "Queen", type: "track" }',
        role: 'user',
        requiredPerm: 'authenticated',
        responseStatus: '200 OK'
    },
    login: {
        method: 'POST',
        endpoint: '/api/auth/login',
        body: '{ email: "user@music.com", password: "•••••••" }',
        role: 'public',
        requiredPerm: 'none',
        responseStatus: '200 OK'
    },
    playlist: {
        method: 'POST',
        endpoint: '/api/playlists',
        body: '{ name: "Mi Playlist", description: "..." }',
        role: 'user',
        requiredPerm: 'authenticated',
        responseStatus: '201 Created'
    }
};

let currentLayer = -1;
let flowInterval = null;
let startTime = 0;

// Simular diferentes IPs
const randomIPs = [
    '192.168.1.100',
    '10.0.0.50',
    '172.16.0.23',
    '192.168.0.105'
];

// Iniciar el flujo de animación
function startFlow(flowType) {
    resetFlow();

    const config = flowConfigs[flowType];

    // Actualizar detalles según el tipo de flujo
    document.getElementById('method-0').textContent = config.method;
    document.getElementById('endpoint-0').textContent = config.endpoint;
    document.getElementById('body-0').textContent = config.body;
    document.getElementById('user-role').textContent = config.role;
    document.getElementById('required-perm').textContent = config.requiredPerm;
    document.getElementById('response-status').textContent = config.responseStatus;

    // IP y request count aleatorios
    document.getElementById('client-ip').textContent = randomIPs[Math.floor(Math.random() * randomIPs.length)];
    document.getElementById('request-count').textContent = Math.floor(Math.random() * 50) + 1;

    startTime = Date.now();
    currentLayer = -1;

    // Activar paquete de animación
    const packet = document.getElementById('packet');
    packet.classList.add('active');

    // Iniciar el procesamiento capa por capa
    flowInterval = setInterval(() => {
        currentLayer++;

        if (currentLayer > 8) {
            clearInterval(flowInterval);
            completeFlow();
            return;
        }

        processLayer(currentLayer);
        updateProgress();
        updateStats();
    }, 1000); // Cada capa tarda 1 segundo
}

// Procesar una capa específica
function processLayer(layerIndex) {
    const layers = document.querySelectorAll('.flow-layer');
    const currentLayerEl = layers[layerIndex];

    if (!currentLayerEl) return;

    // Marcar capa anterior como pasada
    if (layerIndex > 0) {
        const prevLayer = layers[layerIndex - 1];
        prevLayer.classList.remove('active');
        prevLayer.classList.add('passed');

        const prevStatus = prevLayer.querySelector('.layer-status');
        prevStatus.textContent = '✓ Pasado';
        prevStatus.className = 'layer-status status-passed';
    }

    // Activar capa actual
    currentLayerEl.classList.add('active');
    const status = currentLayerEl.querySelector('.layer-status');
    status.textContent = '⏳ Procesando...';
    status.className = 'layer-status status-processing';

    // Hacer scroll suave a la capa actual
    currentLayerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Pequeña probabilidad de bloqueo (para demostración)
    // if (Math.random() < 0.05 && layerIndex > 2) {
    //     blockLayer(layerIndex);
    // }
}

// Bloquear una capa (para simulación de errores)
function blockLayer(layerIndex) {
    clearInterval(flowInterval);

    const layers = document.querySelectorAll('.flow-layer');
    const blockedLayer = layers[layerIndex];

    blockedLayer.classList.remove('active');
    blockedLayer.classList.add('blocked');

    const status = blockedLayer.querySelector('.layer-status');
    status.textContent = '✖ Bloqueado';
    status.className = 'layer-status status-blocked';

    // Actualizar score de seguridad
    document.getElementById('security-score').textContent = '0%';

    setTimeout(() => {
        alert('⚠️ Petición bloqueada por motivos de seguridad!\n\nCapa: ' + blockedLayer.querySelector('h3').textContent);
    }, 500);
}

// Completar el flujo
function completeFlow() {
    const layers = document.querySelectorAll('.flow-layer');
    const lastLayer = layers[8];

    lastLayer.classList.remove('active');
    lastLayer.classList.add('passed');

    const status = lastLayer.querySelector('.layer-status');
    status.textContent = '✓ Completado';
    status.className = 'layer-status status-passed';

    // Remover animación del paquete
    setTimeout(() => {
        document.getElementById('packet').classList.remove('active');
    }, 500);

    // Celebración
    setTimeout(() => {
        createConfetti();
    }, 800);
}

// Actualizar barra de progreso
function updateProgress() {
    const progress = ((currentLayer + 1) / 9) * 100;
    document.getElementById('progress').style.width = progress + '%';
}

// Actualizar estadísticas
function updateStats() {
    const elapsedTime = Date.now() - startTime;
    document.getElementById('total-time').textContent = elapsedTime + 'ms';
    document.getElementById('layers-passed').textContent = (currentLayer + 1) + '/9';

    const score = Math.round(((currentLayer + 1) / 9) * 100);
    document.getElementById('security-score').textContent = score + '%';
}

// Reiniciar el flujo
function resetFlow() {
    if (flowInterval) {
        clearInterval(flowInterval);
    }

    currentLayer = -1;

    const layers = document.querySelectorAll('.flow-layer');
    layers.forEach(layer => {
        layer.classList.remove('active', 'passed', 'blocked');
        const status = layer.querySelector('.layer-status');
        status.textContent = 'Esperando...';
        status.className = 'layer-status status-waiting';
    });

    document.getElementById('progress').style.width = '0%';
    document.getElementById('total-time').textContent = '0ms';
    document.getElementById('layers-passed').textContent = '0/9';
    document.getElementById('security-score').textContent = '100%';

    const packet = document.getElementById('packet');
    packet.classList.remove('active');
}

// Efecto de confetti al completar
function createConfetti() {
    const colors = ['#1db954', '#667eea', '#764ba2', '#f59e0b', '#ef4444'];
    const confettiCount = 50;

    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.style.position = 'fixed';
            confetti.style.width = '10px';
            confetti.style.height = '10px';
            confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.left = Math.random() * window.innerWidth + 'px';
            confetti.style.top = '-20px';
            confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
            confetti.style.zIndex = '9999';
            confetti.style.pointerEvents = 'none';

            document.body.appendChild(confetti);

            const fallDuration = 2000 + Math.random() * 1000;
            const rotation = Math.random() * 360;
            const xMovement = (Math.random() - 0.5) * 200;

            confetti.animate([
                {
                    transform: 'translateY(0) translateX(0) rotate(0deg)',
                    opacity: 1
                },
                {
                    transform: `translateY(${window.innerHeight + 20}px) translateX(${xMovement}px) rotate(${rotation}deg)`,
                    opacity: 0
                }
            ], {
                duration: fallDuration,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
            });

            setTimeout(() => {
                confetti.remove();
            }, fallDuration);
        }, i * 30);
    }
}

// Inicializar event listeners cuando carga la página
document.addEventListener('DOMContentLoaded', () => {
    console.log('Flow Visualizer cargado correctamente');

    // Agregar event listeners a los botones
    const btnSearch = document.getElementById('btn-search');
    const btnLogin = document.getElementById('btn-login');
    const btnPlaylist = document.getElementById('btn-playlist');
    const btnReset = document.getElementById('btn-reset');

    if (btnSearch) {
        btnSearch.addEventListener('click', () => {
            console.log('Iniciando simulación: Búsqueda');
            startFlow('search');
        });
    }

    if (btnLogin) {
        btnLogin.addEventListener('click', () => {
            console.log('Iniciando simulación: Login');
            startFlow('login');
        });
    }

    if (btnPlaylist) {
        btnPlaylist.addEventListener('click', () => {
            console.log('Iniciando simulación: Playlist');
            startFlow('playlist');
        });
    }

    if (btnReset) {
        btnReset.addEventListener('click', () => {
            console.log('Reiniciando flujo');
            resetFlow();
        });
    }

    console.log('Event listeners agregados correctamente');
    console.log('Capas encontradas:', document.querySelectorAll('.flow-layer').length);
});

// Atajos de teclado
document.addEventListener('keydown', (e) => {
    if (e.key === '1') startFlow('search');
    if (e.key === '2') startFlow('login');
    if (e.key === '3') startFlow('playlist');
    if (e.key === 'r' || e.key === 'R') resetFlow();
    if (e.key === 'Escape') resetFlow();
});

// Tooltips informativos
const layerIcons = document.querySelectorAll('.layer-icon');
layerIcons.forEach(icon => {
    icon.addEventListener('mouseenter', function() {
        this.style.transform = 'scale(1.2) rotate(5deg)';
    });

    icon.addEventListener('mouseleave', function() {
        this.style.transform = 'scale(1) rotate(0deg)';
    });
});
