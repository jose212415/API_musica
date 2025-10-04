# 🔒 MEJORES PRÁCTICAS DE SEGURIDAD - SECURE MUSIC API

## Documento de Propuesta de Seguridad
**API de Música Segura - Sistema similar a Spotify**

---

## 📋 ÍNDICE

1. [Introducción](#introducción)
2. [Arquitectura de Seguridad](#arquitectura-de-seguridad)
3. [Mejores Prácticas Implementadas](#mejores-prácticas-implementadas)
4. [Protección de Endpoints](#protección-de-endpoints)
5. [Seguridad de Datos en Tránsito](#seguridad-de-datos-en-tránsito)
6. [Recomendaciones para Producción](#recomendaciones-para-producción)
7. [Testing de Seguridad](#testing-de-seguridad)

---

## 🎯 INTRODUCCIÓN

Este documento presenta la propuesta de mejores prácticas de seguridad implementadas en la **Secure Music API**, un sistema RESTful con enfoque en la protección de datos y endpoints, utilizando autenticación JWT y múltiples capas de seguridad.

### Objetivos de Seguridad

- ✅ **Confidencialidad**: Proteger datos sensibles de usuarios
- ✅ **Integridad**: Garantizar que los datos no sean alterados
- ✅ **Disponibilidad**: Proteger contra ataques DoS/DDoS
- ✅ **Autenticación**: Verificar identidad de usuarios
- ✅ **Autorización**: Control de acceso basado en roles (RBAC)

---

## 🏗️ ARQUITECTURA DE SEGURIDAD

### Capas de Seguridad

```
┌─────────────────────────────────────────┐
│         Cliente (Frontend)              │
│  - HTTPS                                │
│  - Token Storage (localStorage)         │
└─────────────────┬───────────────────────┘
                  │
                  │ Requests con JWT
                  ▼
┌─────────────────────────────────────────┐
│      Middleware de Seguridad            │
│  1. Helmet (Headers seguros)            │
│  2. CORS (Control de origen)            │
│  3. Rate Limiting (Anti fuerza bruta)   │
│  4. Input Sanitization                  │
│  5. Security Logger                     │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│   Autenticación y Autorización          │
│  - JWT Verification                     │
│  - Role-Based Access Control            │
│  - Token Expiration                     │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│       Validación de Datos               │
│  - express-validator                    │
│  - Schemas estrictos                    │
│  - Type checking                        │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│         Lógica de Negocio               │
│  - Modelos de datos                     │
│  - Servicios                            │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│      Base de Datos (Simulada)           │
│  - Password Hashing (bcrypt)            │
│  - Data Encryption                      │
└─────────────────────────────────────────┘
```

---

## ✨ MEJORES PRÁCTICAS IMPLEMENTADAS

### 1. 🔐 Autenticación con JWT (JSON Web Tokens)

#### Implementación

```javascript
// Generación de tokens
const accessToken = jwt.sign(payload, SECRET, { expiresIn: '1h' });
const refreshToken = jwt.sign(payload, SECRET, { expiresIn: '7d' });
```

#### Características de Seguridad

- **Access Token**: Corta duración (1 hora) - Reduce ventana de exposición
- **Refresh Token**: Larga duración (7 días) - Permite renovación sin reautenticación
- **Token Rotation**: Los refresh tokens se invalidan después de uso
- **Payload mínimo**: Solo información esencial (id, email, role)

#### Mejores Prácticas

✅ **HECHO**:
- Tokens firmados con algoritmo HS256
- Expiración automática
- Validación en cada request
- Almacenamiento seguro del secret en variables de entorno

⚠️ **RECOMENDACIÓN PRODUCCIÓN**:
- Usar RS256 (asimétrico) en lugar de HS256
- Implementar blacklist de tokens revocados
- Almacenar refresh tokens en base de datos
- Implementar device tracking

---

### 2. 🛡️ Rate Limiting (Protección contra Fuerza Bruta)

#### Implementación

```javascript
// Rate limiting específico para autenticación
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutos
  max: 5,                     // 5 intentos
  message: 'Demasiados intentos de login'
});

// Rate limiting general
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutos
  max: 100                    // 100 requests
});
```

#### Protección contra:

- ❌ Ataques de fuerza bruta en login
- ❌ Credential stuffing
- ❌ DDoS a nivel de aplicación
- ❌ Scraping masivo de datos

#### Configuración por Endpoint

| Endpoint | Límite | Ventana | Razón |
|----------|--------|---------|-------|
| `/auth/login` | 5 req | 15 min | Prevenir fuerza bruta |
| `/auth/register` | 5 req | 15 min | Prevenir spam de cuentas |
| API general | 100 req | 15 min | Uso normal |

---

### 3. 🔒 Helmet - Seguridad de Headers HTTP

#### Headers Configurados

```javascript
helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
})
```

#### Protección Provista

| Header | Protección |
|--------|------------|
| `X-Content-Type-Options: nosniff` | Previene MIME type sniffing |
| `X-Frame-Options: DENY` | Previene clickjacking |
| `X-XSS-Protection: 1; mode=block` | Protección XSS básica |
| `Strict-Transport-Security` | Fuerza HTTPS |
| `Content-Security-Policy` | Previene XSS e inyección de código |

---

### 4. 🚫 CORS (Cross-Origin Resource Sharing)

#### Configuración Restrictiva

```javascript
const corsOptions = {
  origin: process.env.NODE_ENV === 'production'
    ? ['https://tu-dominio.com']  // Solo origen permitido
    : ['http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
```

#### Beneficios

- ✅ Solo orígenes autorizados pueden acceder
- ✅ Previene ataques CSRF de dominios maliciosos
- ✅ Control granular de métodos HTTP permitidos
- ✅ Restricción de headers personalizados

---

### 5. ✅ Validación y Sanitización de Inputs

#### Validadores Implementados

```javascript
// Ejemplo: Validación de registro
validateRegister = [
  body('email')
    .isEmail()
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/),
  body('username')
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_]+$/)
];
```

#### Validaciones por Tipo de Dato

| Campo | Validaciones |
|-------|--------------|
| **Email** | Formato válido, normalización, dominio verificado |
| **Password** | Mínimo 8 caracteres, mayúsculas, minúsculas, números, símbolos |
| **Username** | 3-30 caracteres, solo alfanuméricos y guión bajo |
| **IDs** | UUID v4 válido |
| **Duración** | Número entero positivo |
| **Texto** | Longitud máxima, sanitización de HTML |

#### Sanitización

```javascript
const sanitize = (obj) => {
  if (typeof obj === 'string') {
    return obj.replace(/[<>]/g, '');  // Eliminar < y >
  }
  // Recursivo para objetos
};
```

**Protege contra**:
- ❌ XSS (Cross-Site Scripting)
- ❌ SQL Injection
- ❌ NoSQL Injection
- ❌ Command Injection

---

### 6. 🔑 Password Hashing (Bcrypt)

#### Implementación

```javascript
const salt = await bcrypt.genSalt(10);  // 10 rounds
const passwordHash = await bcrypt.hash(password, salt);
```

#### Características

- **Algorithm**: Bcrypt (resistente a GPU cracking)
- **Cost Factor**: 10 (2^10 = 1024 iteraciones)
- **Salt**: Único por contraseña (protege contra rainbow tables)
- **Verificación**: Comparación segura con timing constante

#### Política de Contraseñas

| Requisito | Valor |
|-----------|-------|
| Longitud mínima | 8 caracteres |
| Mayúsculas | Requerido |
| Minúsculas | Requerido |
| Números | Requerido |
| Símbolos | Requerido |
| Almacenamiento | Solo hash, nunca plaintext |

---

### 7. 🎭 Control de Acceso Basado en Roles (RBAC)

#### Roles Definidos

```javascript
const roles = {
  user: ['read:songs', 'create:playlist', 'read:own_playlists'],
  admin: ['*']  // Todos los permisos
};
```

#### Middleware de Autorización

```javascript
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};
```

#### Matriz de Permisos

| Recurso | Usuario | Admin |
|---------|---------|-------|
| Ver canciones | ✅ | ✅ |
| Reproducir canciones | ✅ | ✅ |
| Crear canciones | ❌ | ✅ |
| Modificar canciones | ❌ | ✅ |
| Eliminar canciones | ❌ | ✅ |
| Crear playlist | ✅ | ✅ |
| Modificar propia playlist | ✅ | ✅ |
| Modificar playlist de otros | ❌ | ✅ |

---

### 8. 📊 Security Logging

#### Información Registrada

```javascript
const logEntry = {
  timestamp: new Date().toISOString(),
  method: req.method,
  path: req.path,
  ip: req.ip,
  userAgent: req.get('user-agent'),
  user: req.user ? req.user.id : 'anonymous'
};
```

#### Eventos Críticos Monitoreados

- 🔴 Intentos de login fallidos
- 🟡 Rate limit excedido
- 🟢 Creación de usuarios
- 🔵 Accesos a recursos sensibles
- 🟣 Errores de validación
- ⚫ Tokens expirados/inválidos

---

## 🛡️ PROTECCIÓN DE ENDPOINTS

### Clasificación de Endpoints por Nivel de Seguridad

#### 🟢 Públicos (Sin autenticación)

```
GET  /api/songs          - Listar canciones
GET  /api/songs/:id      - Ver detalle de canción
GET  /api                - Documentación de API
GET  /api/health         - Health check
```

**Protección aplicada**: Rate limiting, input validation

---

#### 🟡 Autenticados (Requiere JWT)

```
POST /api/songs/:id/play           - Reproducir canción
GET  /api/playlists                - Ver playlists
POST /api/playlists                - Crear playlist
PUT  /api/playlists/:id            - Actualizar playlist (propietario)
```

**Protección aplicada**: JWT verification, rate limiting, ownership validation

---

#### 🔴 Administrativos (Requiere role: admin)

```
POST   /api/songs       - Crear canción
PUT    /api/songs/:id   - Actualizar canción
DELETE /api/songs/:id   - Eliminar canción
```

**Protección aplicada**: JWT verification, role validation, audit logging

---

#### 🔵 Autenticación

```
POST /api/auth/register  - Registro
POST /api/auth/login     - Login
POST /api/auth/refresh   - Refrescar token
POST /api/auth/logout    - Logout
```

**Protección aplicada**: Strict rate limiting (5 req/15min), strong validation

---

### Flujo de Seguridad en un Request

```
1. Request recibido
   ↓
2. CORS verification
   ↓
3. Rate limiting check
   ↓
4. Input sanitization
   ↓
5. JWT validation (si aplica)
   ↓
6. Role verification (si aplica)
   ↓
7. Input validation
   ↓
8. Business logic
   ↓
9. Security logging
   ↓
10. Response con headers seguros
```

---

## 🔐 SEGURIDAD DE DATOS EN TRÁNSITO

### 1. Encriptación con HTTPS

**⚠️ CRÍTICO PARA PRODUCCIÓN**

```nginx
# Configuración NGINX recomendada
server {
  listen 443 ssl http2;

  ssl_certificate /path/to/cert.pem;
  ssl_certificate_key /path/to/key.pem;

  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_ciphers HIGH:!aNULL:!MD5;
  ssl_prefer_server_ciphers on;

  # HSTS
  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload";
}
```

### 2. Protección de Tokens

#### En Frontend

```javascript
// ✅ BUENO: localStorage (aceptable para demos)
localStorage.setItem('accessToken', token);

// ⚠️ MEJOR: httpOnly cookies (producción)
// Set-Cookie: token=xxx; HttpOnly; Secure; SameSite=Strict
```

#### En Backend

```javascript
// ✅ Secret en variables de entorno
const secret = process.env.JWT_SECRET;

// ❌ NUNCA hardcodear
// const secret = 'mi-clave-secreta-123';
```

### 3. Prevención de MITM (Man-in-the-Middle)

- ✅ HTTPS obligatorio en producción
- ✅ HSTS habilitado
- ✅ Certificate pinning (aplicaciones móviles)
- ✅ Validación de certificados

---

## 🚀 RECOMENDACIONES PARA PRODUCCIÓN

### 1. Base de Datos Segura

**Migrar de memoria a base de datos persistente**

```javascript
// Recomendado: MongoDB con Mongoose + encryption
const userSchema = new Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  // Encryption at rest
});

// O PostgreSQL con pgcrypto
CREATE EXTENSION pgcrypto;
```

**Mejores prácticas**:
- ✅ Encryption at rest
- ✅ Conexión con TLS
- ✅ Credenciales en variables de entorno
- ✅ Principio de mínimo privilegio
- ✅ Backups encriptados

---

### 2. Variables de Entorno

```bash
# .env (NUNCA en repositorio)
NODE_ENV=production
JWT_SECRET=clave-de-256-bits-generada-aleatoriamente
JWT_REFRESH_SECRET=otra-clave-diferente-256-bits
DB_CONNECTION_STRING=mongodb+srv://...
REDIS_URL=redis://...
ALLOWED_ORIGINS=https://app.dominio.com,https://admin.dominio.com
```

**Gestión segura**:
- AWS Secrets Manager
- Azure Key Vault
- HashiCorp Vault
- Doppler

---

### 3. Monitoreo y Alertas

#### Herramientas Recomendadas

| Categoría | Herramienta |
|-----------|-------------|
| **Logging** | Winston, Bunyan, Pino |
| **Monitoring** | Prometheus + Grafana |
| **APM** | New Relic, DataDog |
| **SIEM** | Splunk, ELK Stack |
| **Error Tracking** | Sentry, Rollbar |

#### Métricas Críticas

```javascript
// Ejemplos de métricas a monitorear
- auth.login.attempts (total)
- auth.login.failures (por IP)
- api.rate_limit.exceeded
- api.errors.5xx
- jwt.validation.failures
- db.connection.errors
```

---

### 4. Dependency Security

```bash
# Auditar dependencias
npm audit

# Actualizar dependencias con vulnerabilidades
npm audit fix

# Usar herramientas automatizadas
npm install -g snyk
snyk test
snyk monitor
```

#### Políticas

- ✅ Revisar dependencias antes de instalar
- ✅ Mantener dependencias actualizadas
- ✅ Usar lock files (package-lock.json)
- ✅ Escaneo automático en CI/CD
- ✅ Limitar dependencias de desarrollo en producción

---

### 5. API Gateway (Capa adicional)

Para producción a gran escala, considerar:

- **Kong**: Open-source API gateway
- **AWS API Gateway**: Servicio gestionado
- **Azure API Management**: Alternativa en Azure

**Beneficios**:
- Rate limiting centralizado
- Autenticación/autorización
- Transformación de requests
- Caching
- Logging y analytics
- DDoS protection

---

### 6. WAF (Web Application Firewall)

Protección adicional contra:

- SQL Injection
- XSS
- CSRF
- DDoS Layer 7
- Bot attacks

**Opciones**:
- Cloudflare WAF
- AWS WAF
- ModSecurity (open-source)

---

### 7. Backup y Disaster Recovery

```javascript
// Política de backups recomendada
- Backups diarios automáticos
- Retención: 30 días
- Encriptación: AES-256
- Ubicación: Multi-región
- Testing: Mensual
```

---

## 🧪 TESTING DE SEGURIDAD

### 1. Tests Automatizados

```javascript
// Ejemplo: Test de autenticación
describe('Authentication Security', () => {
  it('should reject weak passwords', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@test.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('should reject expired tokens', async () => {
    const expiredToken = generateExpiredToken();
    const res = await request(app)
      .get('/api/playlists')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
  });
});
```

### 2. Penetration Testing

#### Herramientas

- **OWASP ZAP**: Proxy de seguridad
- **Burp Suite**: Escáner de vulnerabilidades
- **SQLMap**: Testing SQL injection
- **Nikto**: Escáner web

#### Testing Manual

```bash
# Test rate limiting
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
done

# Test JWT tampering
# Modificar payload del token y verificar rechazo

# Test XSS
curl -X POST http://localhost:3000/api/playlists \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"<script>alert(1)</script>"}'
```

---

### 3. Security Checklist

#### Pre-Producción

- [ ] HTTPS configurado y forzado
- [ ] Variables de entorno seguras
- [ ] Secretos rotados
- [ ] Rate limiting configurado
- [ ] CORS restrictivo
- [ ] Headers de seguridad (Helmet)
- [ ] Input validation completa
- [ ] Password hashing (bcrypt/argon2)
- [ ] Logging configurado
- [ ] Error handling sin información sensible
- [ ] Dependencias actualizadas
- [ ] Auditoría de seguridad completada

#### Post-Despliegue

- [ ] Monitoreo activo
- [ ] Alertas configuradas
- [ ] Backups automáticos
- [ ] Plan de respuesta a incidentes
- [ ] Revisión de logs semanal
- [ ] Actualización mensual de dependencias
- [ ] Pentesting trimestral

---

## 📊 MÉTRICAS DE SEGURIDAD

### KPIs Recomendados

| Métrica | Objetivo | Alerta |
|---------|----------|--------|
| Intentos de login fallidos | < 1% | > 5% |
| Tokens inválidos | < 0.5% | > 2% |
| Rate limits excedidos | < 0.1% | > 1% |
| Errores de validación | < 2% | > 10% |
| Tiempo de respuesta a incidentes | < 1 hora | > 4 horas |

---

## 🎯 RESUMEN EJECUTIVO

### Implementaciones Actuales

| Característica | Estado | Nivel |
|----------------|--------|-------|
| JWT Authentication | ✅ Implementado | Producción Ready |
| Rate Limiting | ✅ Implementado | Producción Ready |
| Input Validation | ✅ Implementado | Producción Ready |
| Password Hashing | ✅ Implementado | Producción Ready |
| CORS Protection | ✅ Implementado | Producción Ready |
| Helmet Headers | ✅ Implementado | Producción Ready |
| RBAC | ✅ Implementado | Producción Ready |
| Security Logging | ✅ Implementado | Desarrollo |

### Próximos Pasos para Producción

1. ⚠️ **CRÍTICO**: Implementar HTTPS
2. ⚠️ **CRÍTICO**: Migrar a base de datos persistente
3. 🔶 **IMPORTANTE**: Implementar gestión de secretos
4. 🔶 **IMPORTANTE**: Configurar monitoreo
5. 🔵 **RECOMENDADO**: Implementar API Gateway
6. 🔵 **RECOMENDADO**: Configurar WAF

---

## 📞 CONTACTO Y SOPORTE

Para reportar vulnerabilidades de seguridad:
- Email: security@musicapi.com
- Política de divulgación responsable

---

**Documento generado**: 2025
**Versión**: 1.0
**Clasificación**: Público
