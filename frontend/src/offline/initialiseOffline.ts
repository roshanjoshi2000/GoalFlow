import { offlineDb } from './offlineDb'

export async function initialiseOfflineDatabase() {
  try {
    await offlineDb.open()
    console.info('GoalFlow IndexedDB initialised')
  } catch (error) {
    console.error('IndexedDB initialisation failed', error)
  }
}
