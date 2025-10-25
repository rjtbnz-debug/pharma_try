const request = require('supertest');
const app = require('../src/app');
const store = require('../src/data/store');
const { PharmacyStatus } = require('../src/constants');

const adminCredentials = {
  email: 'admin@pharma.com',
  password: 'AdminPass123!'
};

describe('Authentication and pharmacy onboarding flow', () => {
  beforeEach(() => {
    store.reset();
  });

  it('handles pharmacy registration, approval, login, and token lifecycle', async () => {
    const registrationPayload = {
      name: 'Healthy Pharmacy',
      email: 'contact@healthy.test',
      password: 'StrongPass1!'
    };

    const registerResponse = await request(app)
      .post('/auth/pharmacy/register')
      .send(registrationPayload)
      .expect(201);

    expect(registerResponse.body.pharmacy).toMatchObject({
      name: registrationPayload.name,
      email: registrationPayload.email.toLowerCase(),
      status: PharmacyStatus.PENDING
    });
    expect(registerResponse.body.pharmacy).not.toHaveProperty('passwordHash');
    const pharmacyId = registerResponse.body.pharmacy.id;
    const storedPharmacy = store.getPharmacyById(pharmacyId);
    expect(storedPharmacy.passwordHash).not.toBe(registrationPayload.password);

    await request(app)
      .post('/auth/pharmacy/register')
      .send(registrationPayload)
      .expect(409);

    await request(app)
      .post('/auth/pharmacy/login')
      .send({ email: registrationPayload.email, password: registrationPayload.password })
      .expect(403);

    const adminLoginResponse = await request(app)
      .post('/auth/admin/login')
      .send(adminCredentials)
      .expect(200);

    const adminAccessToken = adminLoginResponse.body.accessToken;
    const adminRefreshToken = adminLoginResponse.body.refreshToken;
    expect(adminAccessToken).toBeDefined();
    expect(adminRefreshToken).toBeDefined();

    const listResponse = await request(app)
      .get('/admin/pharmacies')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(listResponse.body.pharmacies).toHaveLength(1);
    expect(listResponse.body.pharmacies[0].status).toBe(PharmacyStatus.PENDING);

    const approveResponse = await request(app)
      .post(`/admin/pharmacies/${pharmacyId}/approve`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(approveResponse.body.pharmacy.status).toBe(PharmacyStatus.APPROVED);

    const pharmacyLoginResponse = await request(app)
      .post('/auth/pharmacy/login')
      .send({ email: registrationPayload.email, password: registrationPayload.password })
      .expect(200);

    const pharmacyAccessToken = pharmacyLoginResponse.body.accessToken;
    const pharmacyRefreshToken = pharmacyLoginResponse.body.refreshToken;
    expect(pharmacyAccessToken).toBeDefined();
    expect(pharmacyRefreshToken).toBeDefined();
    expect(pharmacyLoginResponse.body.pharmacy.status).toBe(PharmacyStatus.APPROVED);

    const selfResponse = await request(app)
      .get('/pharmacies/me')
      .set('Authorization', `Bearer ${pharmacyAccessToken}`)
      .expect(200);

    expect(selfResponse.body.pharmacy.id).toBe(pharmacyId);

    await request(app)
      .get('/admin/pharmacies')
      .set('Authorization', `Bearer ${pharmacyAccessToken}`)
      .expect(403);

    const refreshResponse = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: pharmacyRefreshToken })
      .expect(200);

    expect(refreshResponse.body.accessToken).toBeDefined();
    expect(refreshResponse.body.refreshToken).toBeDefined();
    expect(refreshResponse.body.refreshToken).not.toBe(pharmacyRefreshToken);

    await request(app)
      .post('/auth/logout')
      .send({ refreshToken: adminRefreshToken })
      .expect(204);

    await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: adminRefreshToken })
      .expect(401);
  });

  it('records rejection decisions and prevents rejected pharmacy login', async () => {
    const registrationPayload = {
      name: 'Community Pharmacy',
      email: 'hello@community.test',
      password: 'AnotherPass1!'
    };

    const registerResponse = await request(app)
      .post('/auth/pharmacy/register')
      .send(registrationPayload)
      .expect(201);

    const pharmacyId = registerResponse.body.pharmacy.id;

    const adminLoginResponse = await request(app)
      .post('/auth/admin/login')
      .send(adminCredentials)
      .expect(200);

    const adminAccessToken = adminLoginResponse.body.accessToken;

    const rejectionReason = 'Incomplete documentation';

    const rejectResponse = await request(app)
      .post(`/admin/pharmacies/${pharmacyId}/reject`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ reason: rejectionReason })
      .expect(200);

    expect(rejectResponse.body.pharmacy.status).toBe(PharmacyStatus.REJECTED);
    expect(rejectResponse.body.pharmacy.rejectionReason).toBe(rejectionReason);
    expect(rejectResponse.body.pharmacy.statusHistory).toHaveLength(2);

    const loginResponse = await request(app)
      .post('/auth/pharmacy/login')
      .send({ email: registrationPayload.email, password: registrationPayload.password })
      .expect(403);

    expect(loginResponse.body.error.message).toContain(rejectionReason);
  });
});
