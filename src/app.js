const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const store = require('./data/store');
const { Roles, PharmacyStatus } = require('./constants');
const {
  ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
  PASSWORD_SALT_ROUNDS
} = require('./config');
const { AppError, errorHandler } = require('./errors');
const { toPublicPharmacy } = require('./utils/pharmacy');

const app = express();
app.use(express.json());

const validateEmail = (email) => /.+@.+\..+/.test(email);

const issueTokensForUser = (user) => {
  const payload = { sub: user.id, role: user.role };
  const accessToken = jwt.sign({ ...payload, type: 'access' }, ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL
  });
  const refreshToken = jwt.sign({ ...payload, type: 'refresh' }, REFRESH_TOKEN_SECRET, {
    expiresIn: REFRESH_TOKEN_TTL
  });

  store.addRefreshToken(refreshToken, payload);

  return {
    accessToken,
    refreshToken
  };
};

const authenticate = (allowedRoles = []) => (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Unauthorized', 401));
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);

    if (decoded.type !== 'access') {
      return next(new AppError('Unauthorized', 401));
    }

    req.user = {
      id: decoded.sub,
      role: decoded.role
    };

    if (allowedRoles.length && !allowedRoles.includes(decoded.role)) {
      return next(new AppError('Forbidden', 403));
    }

    return next();
  } catch (err) {
    return next(new AppError('Unauthorized', 401));
  }
};

app.post('/auth/pharmacy/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      throw new AppError('Name, email, and password are required', 400);
    }

    if (!validateEmail(email)) {
      throw new AppError('A valid email address is required', 400);
    }

    if (password.length < 8) {
      throw new AppError('Password must be at least 8 characters long', 400);
    }

    const normalizedEmail = email.toLowerCase();

    if (store.getPharmacyByEmail(normalizedEmail)) {
      throw new AppError('Pharmacy with this email already exists', 409);
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      throw new AppError('Name must not be empty', 400);
    }

    const passwordHash = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
    const pharmacy = store.createPharmacy({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash
    });

    return res.status(201).json({ pharmacy: toPublicPharmacy(pharmacy) });
  } catch (err) {
    return next(err instanceof AppError ? err : new AppError(err.message, 500));
  }
});

app.post('/auth/pharmacy/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const pharmacy = store.getPharmacyByEmail(email);

    if (!pharmacy) {
      throw new AppError('Invalid credentials', 401);
    }

    const isMatch = await bcrypt.compare(password, pharmacy.passwordHash);

    if (!isMatch) {
      throw new AppError('Invalid credentials', 401);
    }

    if (pharmacy.status === PharmacyStatus.PENDING) {
      throw new AppError('Pharmacy registration pending approval', 403);
    }

    if (pharmacy.status === PharmacyStatus.REJECTED) {
      const message = pharmacy.rejectionReason
        ? `Pharmacy registration rejected: ${pharmacy.rejectionReason}`
        : 'Pharmacy registration rejected';
      throw new AppError(message, 403);
    }

    const tokens = issueTokensForUser(pharmacy);

    return res.json({ pharmacy: toPublicPharmacy(pharmacy), ...tokens });
  } catch (err) {
    return next(err instanceof AppError ? err : new AppError(err.message, 500));
  }
});

app.post('/auth/admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const adminUser = store.getAdminUser();

    if (adminUser.email.toLowerCase() !== email.toLowerCase()) {
      throw new AppError('Invalid credentials', 401);
    }

    const isMatch = await bcrypt.compare(password, adminUser.passwordHash);

    if (!isMatch) {
      throw new AppError('Invalid credentials', 401);
    }

    const tokens = issueTokensForUser(adminUser);

    return res.json({
      admin: {
        id: adminUser.id,
        email: adminUser.email,
        role: adminUser.role
      },
      ...tokens
    });
  } catch (err) {
    return next(err instanceof AppError ? err : new AppError(err.message, 500));
  }
});

app.post('/auth/refresh', (req, res, next) => {
  const { refreshToken } = req.body || {};

  if (!refreshToken) {
    return next(new AppError('Refresh token is required', 400));
  }

  try {
    const decoded = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);

    if (decoded.type !== 'refresh') {
      throw new AppError('Invalid token type', 401);
    }

    if (!store.isRefreshTokenActive(refreshToken)) {
      throw new AppError('Invalid refresh token', 401);
    }

    store.invalidateRefreshToken(refreshToken);

    let user;
    if (decoded.role === Roles.ADMIN) {
      const admin = store.getAdminUser();
      if (admin.id === decoded.sub) {
        user = admin;
      }
    } else {
      user = store.getPharmacyById(decoded.sub);
    }

    if (!user) {
      throw new AppError('User not found for token', 404);
    }

    const tokens = issueTokensForUser(user);
    return res.json(tokens);
  } catch (err) {
    if (err instanceof AppError) {
      return next(err);
    }

    return next(new AppError('Invalid refresh token', 401));
  }
});

app.post('/auth/logout', (req, res, next) => {
  const { refreshToken } = req.body || {};

  if (!refreshToken) {
    return next(new AppError('Refresh token is required', 400));
  }

  store.invalidateRefreshToken(refreshToken);

  return res.status(204).send();
});

app.get(
  '/admin/pharmacies',
  authenticate([Roles.ADMIN]),
  (_req, res) => {
    const pharmacies = store.listPharmacies().map((pharmacy) => toPublicPharmacy(pharmacy));
    return res.json({ pharmacies });
  }
);

app.post(
  '/admin/pharmacies/:id/approve',
  authenticate([Roles.ADMIN]),
  (req, res, next) => {
    const pharmacy = store.getPharmacyById(req.params.id);
    if (!pharmacy) {
      return next(new AppError('Pharmacy not found', 404));
    }

    store.updatePharmacyStatus(pharmacy.id, PharmacyStatus.APPROVED);

    return res.json({ pharmacy: toPublicPharmacy(pharmacy) });
  }
);

app.post(
  '/admin/pharmacies/:id/reject',
  authenticate([Roles.ADMIN]),
  (req, res, next) => {
    const pharmacy = store.getPharmacyById(req.params.id);
    if (!pharmacy) {
      return next(new AppError('Pharmacy not found', 404));
    }

    const { reason } = req.body || {};
    store.updatePharmacyStatus(pharmacy.id, PharmacyStatus.REJECTED, reason || null);

    return res.json({ pharmacy: toPublicPharmacy(pharmacy) });
  }
);

app.get(
  '/pharmacies/me',
  authenticate([Roles.PHARMACY]),
  (req, res, next) => {
    const pharmacy = store.getPharmacyById(req.user.id);

    if (!pharmacy) {
      return next(new AppError('Pharmacy not found', 404));
    }

    return res.json({ pharmacy: toPublicPharmacy(pharmacy) });
  }
);

app.use((req, res, next) => next(new AppError('Not Found', 404)));
app.use(errorHandler);

module.exports = app;
