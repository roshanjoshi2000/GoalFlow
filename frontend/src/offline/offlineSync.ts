import { offlineDb } from './offlineDb'
import { getUserId } from './offlineRequest'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

export async function synchroniseOfflineData(
  token: string
): Promise<void> {
  if (!navigator.onLine) return

  const userId = getUserId(token)

  if (!navigator.locks) {
    throw new Error('Synchronisation requires Web Locks support')
  }

  await navigator.locks.request(
    `goalflow-sync-${userId}`,
    async () => {
      while (navigator.onLine) {
        const operations = await offlineDb.syncQueue
          .where('userId')
          .equals(userId)
          .sortBy('createdAt')

        const operation = operations[0]

        if (!operation) break

        try {
          getUserId(token)

          const response = await fetch(
            `${API_URL}${operation.path}`,
            {
              method: operation.method,
              cache: 'no-store',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: operation.payload === undefined
                ? undefined
                : JSON.stringify(operation.payload),
              signal: AbortSignal.timeout(15000),
            }
          )

          const data = await response.json()
            .catch(() => null)

          if (
            !response.ok ||
            !data ||
            data.success !== true
          ) {
            throw new Error(
              data?.message ||
              `Synchronisation failed: ${response.status}`
            )
          }

          await offlineDb.syncQueue.delete(
            operation.id
          )

          console.info(
            'GoalFlow synchronised:',
            operation.method,
            operation.path
          )
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : 'Unknown synchronisation error'

          await offlineDb.syncQueue.update(
            operation.id,
            {
              attempts: operation.attempts + 1,
              lastError: message,
            }
          )

          console.warn(
            'GoalFlow synchronisation paused:',
            message
          )

          throw error
        }
      }

      console.info('GoalFlow sync queue processed')
    }
  )
}
