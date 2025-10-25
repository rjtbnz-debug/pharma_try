const Roles = Object.freeze({
  ADMIN: 'admin',
  PHARMACY: 'pharmacy'
});

const PharmacyStatus = Object.freeze({
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected'
});

module.exports = {
  Roles,
  PharmacyStatus
};
