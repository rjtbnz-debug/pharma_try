import { InventoryItem } from '../types';

export const sampleInventory: InventoryItem[] = [
  {
    id: 'inv-1',
    name: 'Amoxicillin 500mg Capsules',
    quantity: 320,
    unit: 'boxes',
    threshold: 200,
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    source: 'LOCAL',
  },
  {
    id: 'inv-2',
    name: 'Paracetamol 650mg Tablets',
    quantity: 480,
    unit: 'boxes',
    threshold: 250,
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    source: 'LOCAL',
  },
  {
    id: 'inv-3',
    name: 'Vitamin C Chewable',
    quantity: 90,
    unit: 'bottles',
    threshold: 120,
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    source: 'LOCAL',
  },
];
