import type {
  GoalPackage,
  PackageDetails,
  AdoptedPackage,
} from './packageTypes'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

async function request<T>(
  path: string,
  token: string,
  method = 'GET'
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok || !data || data.success === false) {
    throw new Error(
      data?.message || 'Unable to complete request'
    )
  }

  return data as T
}

export const packageApi = {
  async getAll(token: string) {
    const data = await request<{
      success: boolean
      packages: GoalPackage[]
    }>('/packages', token)

    return data.packages
  },

  async getById(token: string, id: string) {
    const data = await request<{
      success: boolean
      package: PackageDetails
    }>(`/packages/${id}`, token)

    return data.package
  },

  async adopt(token: string, id: string) {
    const data = await request<{
      success: boolean
      package: AdoptedPackage
    }>(`/packages/${id}/adopt`, token, 'POST')

    return data.package
  },
}
