const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

class User {
  constructor(email, password, username, role = 'user') {
    this.id = uuidv4();
    this.email = email.toLowerCase();
    this.username = username;
    this.passwordHash = null;
    this.role = role; // 'user' o 'admin'
    this.createdAt = new Date().toISOString();
    this.isActive = true;
    this.lastLogin = null;
  }

  /**
   * Hash de la contraseña antes de almacenar
   */
  async setPassword(password) {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(password, salt);
  }

  /**
   * Verificar contraseña
   */
  async verifyPassword(password) {
    return await bcrypt.compare(password, this.passwordHash);
  }

  /**
   * Devolver objeto sin información sensible
   */
  toJSON() {
    return {
      id: this.id,
      email: this.email,
      username: this.username,
      role: this.role,
      createdAt: this.createdAt,
      lastLogin: this.lastLogin
    };
  }
}

module.exports = User;
