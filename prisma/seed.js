const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@pharma-try.com';
  const passwordHash = '$2b$10$h5d6g0M0jO1oR0yK0QzE.uq0NfU7Qc1Z4VhP8Z9a9/4CwZ0yLrhki';

  const admin = await prisma.admin.upsert({
    where: { email: adminEmail },
    update: {
      isActive: true,
      role: 'SUPER_ADMIN',
      metadata: {
        seededAt: new Date().toISOString()
      }
    },
    create: {
      email: adminEmail,
      passwordHash,
      firstName: 'Super',
      lastName: 'Admin',
      phone: '+15551230000',
      role: 'SUPER_ADMIN',
      metadata: {
        seededAt: new Date().toISOString()
      }
    }
  });

  const pharmacy = await prisma.pharmacy.upsert({
    where: { licenseNumber: 'LIC-123456' },
    update: {
      ownerAdminId: admin.id,
      status: 'ACTIVE',
      isActive: true,
      isVerified: true,
      metadata: {
        updatedViaSeed: true
      }
    },
    create: {
      ownerAdminId: admin.id,
      name: 'Downtown Health Pharmacy',
      email: 'contact@downtownhealth.com',
      phone: '+15557654321',
      supportEmail: 'support@downtownhealth.com',
      licenseNumber: 'LIC-123456',
      registrationNo: 'REG-987654',
      addressLine1: '123 Health Ave',
      addressLine2: 'Suite 100',
      city: 'Metropolis',
      state: 'NY',
      postalCode: '10001',
      country: 'USA',
      status: 'ACTIVE',
      isActive: true,
      isVerified: true,
      metadata: {
        timezone: 'America/New_York',
        seeded: true
      }
    }
  });

  await prisma.pharmacyProfile.upsert({
    where: { pharmacyId: pharmacy.id },
    update: {
      contactName: 'Jane Doe',
      contactEmail: 'jane.doe@downtownhealth.com',
      contactPhone: '+15557650000',
      operatingHours: 'Mon-Fri 08:00-20:00, Sat 09:00-18:00',
      website: 'https://downtownhealth.com',
      deliveryInfo: 'Free local delivery on orders over $20',
      logoUrl: 'https://cdn.example.com/pharmacies/downtown-health/logo.png',
      documentUrls: [
        'https://cdn.example.com/pharmacies/downtown-health/license.pdf'
      ],
      metadata: {
        seeded: true
      }
    },
    create: {
      pharmacyId: pharmacy.id,
      contactName: 'Jane Doe',
      contactEmail: 'jane.doe@downtownhealth.com',
      contactPhone: '+15557650000',
      operatingHours: 'Mon-Fri 08:00-20:00, Sat 09:00-18:00',
      website: 'https://downtownhealth.com',
      deliveryInfo: 'Free local delivery on orders over $20',
      logoUrl: 'https://cdn.example.com/pharmacies/downtown-health/logo.png',
      documentUrls: [
        'https://cdn.example.com/pharmacies/downtown-health/license.pdf'
      ],
      metadata: {
        seeded: true
      }
    }
  });

  const medicineDefinitions = [
    {
      data: {
        name: 'Amoxicillin 500mg Capsules',
        sku: 'AMOX500',
        description: 'Broad-spectrum antibiotic for bacterial infections.',
        category: 'Antibiotics',
        unit: 'capsule',
        price: '12.50',
        minStock: 20,
        isPrescriptionRequired: true,
        metadata: {
          dosage: 'Take one capsule every 8 hours'
        }
      },
      batches: [
        {
          batchNumber: 'BATCH-AMOX-001',
          status: 'AVAILABLE',
          quantity: 200,
          availableQuantity: 200,
          costPrice: '6.50',
          price: '12.50',
          manufactureDate: new Date('2024-06-15T00:00:00.000Z'),
          expiryDate: new Date('2026-06-14T00:00:00.000Z'),
          metadata: {
            storage: 'Store below 25°C'
          }
        },
        {
          batchNumber: 'BATCH-AMOX-EX-002',
          status: 'LOW_STOCK',
          quantity: 50,
          availableQuantity: 20,
          costPrice: '6.75',
          price: '12.50',
          manufactureDate: new Date('2023-12-01T00:00:00.000Z'),
          expiryDate: new Date('2025-11-30T00:00:00.000Z'),
          metadata: {
            note: 'Promotional batch'
          }
        }
      ]
    },
    {
      data: {
        name: 'Ibuprofen 200mg Tablets',
        sku: 'IBU200',
        description: 'Pain reliever and anti-inflammatory tablets.',
        category: 'Analgesics',
        unit: 'tablet',
        price: '5.75',
        minStock: 50,
        isPrescriptionRequired: false,
        metadata: {
          dosage: 'Take one tablet every 6-8 hours as needed'
        }
      },
      batches: [
        {
          batchNumber: 'BATCH-IBU-001',
          status: 'AVAILABLE',
          quantity: 500,
          availableQuantity: 480,
          costPrice: '2.10',
          price: '5.75',
          manufactureDate: new Date('2024-04-10T00:00:00.000Z'),
          expiryDate: new Date('2026-04-09T00:00:00.000Z'),
          metadata: {
            storage: 'Keep in a cool dry place'
          }
        }
      ]
    }
  ];

  for (const item of medicineDefinitions) {
    const medicine = await prisma.medicine.upsert({
      where: {
        pharmacyId_sku: {
          pharmacyId: pharmacy.id,
          sku: item.data.sku
        }
      },
      update: {
        name: item.data.name,
        description: item.data.description,
        category: item.data.category,
        unit: item.data.unit,
        price: item.data.price,
        minStock: item.data.minStock,
        isPrescriptionRequired: item.data.isPrescriptionRequired,
        metadata: item.data.metadata,
        isActive: true
      },
      create: {
        pharmacyId: pharmacy.id,
        ...item.data
      }
    });

    for (const batch of item.batches) {
      await prisma.medicineBatch.upsert({
        where: {
          medicineId_batchNumber: {
            medicineId: medicine.id,
            batchNumber: batch.batchNumber
          }
        },
        update: {
          status: batch.status,
          quantity: batch.quantity,
          availableQuantity: batch.availableQuantity,
          costPrice: batch.costPrice,
          price: batch.price,
          manufactureDate: batch.manufactureDate,
          expiryDate: batch.expiryDate,
          metadata: batch.metadata
        },
        create: {
          medicineId: medicine.id,
          pharmacyId: pharmacy.id,
          ...batch
        }
      });
    }
  }

  console.log('Seed data applied successfully.');
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
