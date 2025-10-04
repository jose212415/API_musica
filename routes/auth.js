const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { users, refreshTokens } = require('../config/db');
const { validateRegister, validateLogin } = require('../middleware/validators');
const { authLimiter } = require('../middleware/security');

/**
 * Generar tokens JWT (access y refresh)
 */
const generateTokens = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  });

  const refreshToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });

  return { accessToken, refreshToken };
};

/**
 * POST /api/auth/register
 * Registrar nuevo usuario
 */
router.post('/register', authLimiter, validateRegister, async (req, res) => {
  try {
    const { email, password, username } = req.body;

    // Verificar si el usuario ya existe
    const existingUser = users.find(u => u.email === email.toLowerCase());
    if (existingUser) {
      return res.status(409).json({
        error: 'El email ya está registrado',
        code: 'EMAIL_EXISTS'
      });
    }

    const existingUsername = users.find(u => u.username === username);
    if (existingUsername) {
      return res.status(409).json({
        error: 'El nombre de usuario ya está en uso',
        code: 'USERNAME_EXISTS'
      });
    }

    // Crear nuevo usuario
    const user = new User(email, password, username);
    await user.setPassword(password);
    users.push(user);

    // Generar tokens
    const { accessToken, refreshToken } = generateTokens(user);
    refreshTokens.add(refreshToken);

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      user: user.toJSON(),
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({
      error: 'Error al registrar usuario',
      code: 'REGISTRATION_ERROR'
    });
  }
});

/**
 * POST /api/auth/login
 * Iniciar sesión
 */
router.post('/login', authLimiter, validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario
    const user = users.find(u => u.email === email.toLowerCase());
    if (!user) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Verificar contraseña
    const isValidPassword = await user.verifyPassword(password);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Verificar si el usuario está activo
    if (!user.isActive) {
      return res.status(403).json({
        error: 'Cuenta desactivada',
        code: 'ACCOUNT_INACTIVE'
      });
    }

    // Actualizar último login
    user.lastLogin = new Date().toISOString();

    // Generar tokens
    const { accessToken, refreshToken } = generateTokens(user);
    refreshTokens.add(refreshToken);

    res.json({
      message: 'Inicio de sesión exitoso',
      user: user.toJSON(),
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      error: 'Error al iniciar sesión',
      code: 'LOGIN_ERROR'
    });
  }
});

/**
 * POST /api/auth/refresh
 * Refrescar access token usando refresh token
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        error: 'Refresh token requerido',
        code: 'NO_REFRESH_TOKEN'
      });
    }

    if (!refreshTokens.has(refreshToken)) {
      return res.status(403).json({
        error: 'Refresh token inválido',
        code: 'INVALID_REFRESH_TOKEN'
      });
    }

    jwt.verify(refreshToken, process.env.JWT_SECRET, (err, user) => {
      if (err) {
        refreshTokens.delete(refreshToken);
        return res.status(403).json({
          error: 'Refresh token expirado o inválido',
          code: 'INVALID_REFRESH_TOKEN'
        });
      }

      const payload = {
        id: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '1h'
      });

      res.json({ accessToken });
    });
  } catch (error) {
    console.error('Error en refresh:', error);
    res.status(500).json({
      error: 'Error al refrescar token',
      code: 'REFRESH_ERROR'
    });
  }
});

/**
 * POST /api/auth/logout
 * Cerrar sesión (invalida refresh token)
 */
router.post('/logout', (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      refreshTokens.delete(refreshToken);
    }

    res.json({
      message: 'Sesión cerrada exitosamente'
    });
  } catch (error) {
    console.error('Error en logout:', error);
    res.status(500).json({
      error: 'Error al cerrar sesión',
      code: 'LOGOUT_ERROR'
    });
  }
});

module.exports = router;
