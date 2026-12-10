import { mutateLocalReminder } from './offlineReminders'
import { adoptLocalPackage } from './offlinePackages'
import { offlineDb } from './offlineDb'
import { mutateLocalGoal } from './offlineGoals'

import {
  mutateLocalActivity,
  readLocalActivities,
  localToday,
} from './offlineActivities'

import {
  calculateLocalSummary,
} from './offlineSummary'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

export function getUserId(token: string): string {
  const encoded = token.split('.')[1]

  if (!encoded) {
    throw new Error('Invalid session')
  }

  const payload = JSON.parse(
    atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
  )

  if (
    typeof payload.exp !== 'number' ||
    payload.exp * 1000 <= Date.now()
  ) {
    throw new Error(
      'Session expired. Please sign in again.'
    )
  }

  const userId = payload.userId || payload.sub

  if (typeof userId !== 'string' || !userId) {
    throw new Error('Invalid user session')
  }

  return userId
}

export async function offlineRequest<T>(
  token: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const userId = getUserId(token)
  const method = (options.method || 'GET').toUpperCase()
  const isRead = method === 'GET'

  const url = new URL(path, 'http://localhost')
  const pathname = url.pathname

  const goalRequest =
    pathname === '/goals' ||
    pathname.startsWith('/goals/')

  const activityRequest =
    pathname === '/activities' ||
    pathname.startsWith('/activities/')

  const packageRequest =
    pathname === '/packages' ||
    pathname.startsWith('/packages/')

  const reminderRequest =
    pathname === '/reminders' ||
    pathname.startsWith('/reminders/')

  async function readCache(): Promise<T> {
    if (pathname === '/activities/summary') {
      const summary = await calculateLocalSummary(
        userId,
        url.searchParams.get('date') || localToday()
      )

      return {
        success: true,
        summary,
      } as T
    }

    if (pathname === '/activities') {
      let activities = await readLocalActivities(userId)

      const goalId = url.searchParams.get('goalId')
      const from = url.searchParams.get('from')
      const to = url.searchParams.get('to')

      activities = activities.filter(activity =>
        (!goalId || activity.goalId === goalId) &&
        (!from || activity.activityDate >= from) &&
        (!to || activity.activityDate <= to)
      )

      return {
        success: true,
        count: activities.length,
        activities,
      } as T
    }

    const cached = await offlineDb.responses.get([
      userId,
      path,
    ])

    if (!cached) {
      throw new Error(
        'This data is not available offline yet.'
      )
    }

    return cached.data as T
  }

  async function localOperation(): Promise<T> {
    if (isRead) return readCache()

    const payload = typeof options.body === 'string'
      ? JSON.parse(options.body)
      : undefined

    const mutation = method as 'POST' | 'PATCH' | 'DELETE'

    if (
      (pathname === '/goals' && method === 'POST') ||
      (/^\/goals\/[^/]+$/.test(pathname) &&
        (method === 'PATCH' || method === 'DELETE'))
    ) {
      return await mutateLocalGoal(
        userId,
        pathname,
        mutation,
        payload
      ) as T
    }

    if (
      (pathname === '/activities' && method === 'POST') ||
      (/^\/activities\/[^/]+$/.test(pathname) &&
        pathname !== '/activities/summary' &&
        (method === 'PATCH' || method === 'DELETE'))
    ) {
      return await mutateLocalActivity(
        userId,
        pathname,
        mutation,
        payload
      ) as T
    }

    if (
      (pathname === '/reminders' && method === 'POST') ||
      (/^\/reminders\/[^/]+$/.test(pathname) &&
        (method === 'PATCH' || method === 'DELETE'))
    ) {
      return await mutateLocalReminder(
        userId,
        pathname,
        mutation,
        payload
      ) as T
    }

    const adoption = pathname.match(
      /^\/packages\/([^/]+)\/adopt$/
    )

    if (method === 'POST' && adoption) {
      return await adoptLocalPackage(
        userId,
        adoption[1]
      ) as T
    }

    throw new Error(
      'Connect to the internet to complete this operation.'
    )
  }

  const pending = await offlineDb.syncQueue
    .where('userId')
    .equals(userId)
    .count()

  if (
    !navigator.onLine ||
    (pending > 0 && (goalRequest || activityRequest || packageRequest || reminderRequest))
  ) {
    return localOperation()
  }

  let response: Response

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    })
  } catch (error) {
    if (error instanceof TypeError) {
      return localOperation()
    }

    throw error
  }

  const data = await response.json().catch(() => null)

  if (!response.ok || !data || data.success === false) {
    throw new Error(
      data?.message || 'Unable to complete request'
    )
  }

  if (isRead) {
    try {
      await offlineDb.responses.put({
        userId,
        key: path,
        data,
        updatedAt: Date.now(),
      })
    } catch (error) {
      console.warn('Offline cache write failed', error)
    }
  }

  if (!isRead && (goalRequest || activityRequest || reminderRequest ||
      pathname.startsWith('/packages/'))) {
    try {
      await prepareOfflineData(token)
    } catch (error) {
      console.warn('Offline cache refresh failed', error)
    }
  }

  return data as T
}

export async function prepareOfflineData(
  token: string
): Promise<void> {
  if (!navigator.onLine) return

  const [, , , library] = await Promise.all([
    offlineRequest(token, '/goals'),
    offlineRequest(token, '/activities'),
    offlineRequest(token, '/reminders'),
    offlineRequest<{
      success: boolean
      packages: { id: string }[]
    }>(token, '/packages'),
  ])

  await Promise.all(
    library.packages.map(item =>
      offlineRequest(token, `/packages/${item.id}`)
    )
  )

  console.info('GoalFlow offline data prepared')
}




