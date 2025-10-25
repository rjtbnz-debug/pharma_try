const { v4: uuid } = require('uuid');
const bcrypt = require('bcryptjs');
const { Roles, PharmacyStatus } = require('../constants');
const { PASSWORD_SALT_ROUNDS } = require('../config');

class DataStore {
  constructor() {
    this.reset();
  }

  reset() {
    this.pharmacies = new Map();
    this.pharmaciesByEmail = new Map();
    this.refreshTokens = new Map();
    this.adminUser = {
      id: 'admin-1',
      email: 'admin@pharma.com',
      role: Roles.ADMIN,
      passwordHash: bcrypt.hashSync('AdminPass123!', PASSWORD_SALT_ROUNDS)
    };
  }

  createPharmacy({ name, email, passwordHash }) {
    const normalizedEmail = email.toLowerCase();
    if (this.pharmaciesByEmail.has(normalizedEmail)) {
      throw new Error('Pharmacy with this email already exists');
    }

    const now = new Date().toISOString();
    const pharmacy = {
      id: uuid(),
      name,
      email: normalizedEmail,
      passwordHash,
      role: Roles.PHARMACY,
      status: PharmacyStatus.PENDING,
      rejectionReason: null,
      createdAt: now,
      updatedAt: now,
      statusHistory: [
        {
          status: PharmacyStatus.PENDING,
          changedAt: now,
          reason: null
        }
      ]
    };

    this.pharmacies.set(pharmacy.id, pharmacy);
    this.pharmaciesByEmail.set(normalizedEmail, pharmacy);

    return pharmacy;
  }

  listPharmacies() {
    return Array.from(this.pharmacies.values()).map((pharmacy) => ({
      ...pharmacy,
      statusHistory: pharmacy.statusHistory.map((entry) => ({ ...entry }))
    }));
  }

  getPharmacyByEmail(email) {
    if (!email) return null;
    return this.pharmaciesByEmail.get(email.toLowerCase()) || null;
  }

  getPharmacyById(id) {
    if (!id) return null;
    return this.pharmacies.get(id) || null;
  }

  updatePharmacyStatus(id, status, reason = null) {
    const pharmacy = this.getPharmacyById(id);
    if (!pharmacy) {
      return null;
    }

    const now = new Date().toISOString();
    pharmacy.status = status;
    pharmacy.updatedAt = now;
    pharmacy.rejectionReason = status === PharmacyStatus.REJECTED ? reason : null;
    pharmacy.statusHistory.push({
      status,
      changedAt: now,
      reason: reason || null
    });

    return pharmacy;
  }

  addRefreshToken(token, { sub, role }) {
    this.refreshTokens.set(token, {
      token,
      userId: sub,
      role,
      revoked: false,
      createdAt: new Date().toISOString()
    });
  }

  isRefreshTokenActive(token) {
    const record = this.refreshTokens.get(token);
    return Boolean(record && !record.revoked);
  }

  invalidateRefreshToken(token) {
    const record = this.refreshTokens.get(token);
    if (record) {
      record.revoked = true;
      record.revokedAt = new Date().toISOString();
    }
  }

  getAdminUser() {
    return { ...this.adminUser };
  }
}

const store = new DataStore();

module.exports = store;
