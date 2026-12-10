import type {
  GoalPackage,
  PackageDetails,
  AdoptedPackage,
} from './packageTypes'

import { offlineRequest } from '../offline/offlineRequest'

export const packageApi = {
  async getAll(token: string) {
    const data = await offlineRequest<{
      success: boolean
      packages: GoalPackage[]
    }>(token, '/packages')

    return data.packages
  },

  async getById(token: string, id: string) {
    const data = await offlineRequest<{
      success: boolean
      package: PackageDetails
    }>(token, `/packages/${id}`)

    return data.package
  },

  async adopt(token: string, id: string) {
    const data = await offlineRequest<{
      success: boolean
      package: AdoptedPackage
    }>(token, `/packages/${id}/adopt`, {
      method: 'POST',
    })

    return data.package
  },
}
