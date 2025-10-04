const jwt = require('jsonwebtoken');

/**
 * Middleware de autenticación JWT
 * Verifica el token en el header Authorization
 */
const authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        error: 'Acceso denegado. Token no proporcionado.',
        code: 'NO_TOKEN'
      });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (err) {
        if (err.name === 'TokenExpiredError') {
          return res.status(401).json({
            error: 'Token expirado',
            code: 'TOKEN_EXPIRED'
          });
        }
        return res.status(403).json({
          error: 'Token inválido',
          code: 'INVALID_TOKEN'
        });
      }

      req.user = user;
      next();
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Error en la autenticación',
      code: 'AUTH_ERROR'
    });
  }
};

/**
 * Middleware para verificar roles de usuario
 */
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'No tiene permisos para realizar esta acción',
        code: 'FORBIDDEN'
      });
    }
    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRole
};
