import type { Role } from './users'

export interface AppModule {
  key: string
  label: string
  path: string
  description: string
  roles: Role[]
}

const modules: AppModule[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    description: 'Overall operational overview and key metrics',
    roles: ['admin', 'inventory_manager', 'operations', 'finance', 'analytics'],
  },
  {
    key: 'inventory',
    label: 'Inventory',
    path: '/inventory',
    description: 'Manage medicine stock levels and expirations',
    roles: ['admin', 'inventory_manager'],
  },
  {
    key: 'orders',
    label: 'Orders',
    path: '/orders',
    description: 'Approve purchase orders and track fulfilment workflows',
    roles: ['admin', 'operations'],
  },
  {
    key: 'suppliers',
    label: 'Suppliers',
    path: '/suppliers',
    description: 'Maintain supplier records and compliance',
    roles: ['admin', 'operations'],
  },
  {
    key: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    description: 'Financial and demand forecasting insights',
    roles: ['admin', 'finance', 'analytics'],
  },
]

export const listModulesForRoles = (roles: Role[]) => {
  const normalizedRoles = new Set(roles)
  return modules.filter((module) => module.roles.some((role) => normalizedRoles.has(role)))
}

export const listAllModules = () => [...modules]
