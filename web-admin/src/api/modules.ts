import { apiClient } from './client'

export interface ModuleResponse {
  key: string
  label: string
  path: string
  description: string
  roles: string[]
}

export const fetchModules = async (): Promise<ModuleResponse[]> => {
  const response = await apiClient.get('/modules')
  return response.data.data
}
