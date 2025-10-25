function toPublicPharmacy(pharmacy) {
  if (!pharmacy) return null;
  const { passwordHash, ...rest } = pharmacy;
  return {
    ...rest,
    statusHistory: pharmacy.statusHistory.map((entry) => ({ ...entry }))
  };
}

module.exports = {
  toPublicPharmacy
};
