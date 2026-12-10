import { offlineDb } from './offlineDb'
import { readLocalGoals } from './offlineGoals'
import type { Goal } from '../goals/goalTypes'
import type {
  GoalPackage,
  PackageDetails,
} from '../packages/packageTypes'

export async function adoptLocalPackage(
  userId: string,
  templateId: string
) {
  return offlineDb.transaction(
    'rw',
    offlineDb.goals,
    offlineDb.responses,
    offlineDb.syncQueue,
    async () => {
      const library = await offlineDb.responses.get([
        userId,
        '/packages',
      ])

      const details = await offlineDb.responses.get([
        userId,
        `/packages/${templateId}`,
      ])

      if (!library || !details) {
        throw new Error(
          'Package data is not available offline yet.'
        )
      }

      const libraryData = library.data as {
        success: boolean
        packages: GoalPackage[]
      }

      const detailsData = details.data as {
        success: boolean
        package: PackageDetails
      }

      const template = detailsData.package

      if (
        template.isAdopted ||
        libraryData.packages.some(
          item => item.id === templateId && item.isAdopted
        )
      ) {
        throw new Error(
          'You have already adopted this package.'
        )
      }

      if (!template.goals.length) {
        throw new Error('This package contains no goals.')
      }

      const existingGoals = await readLocalGoals(userId)

      const date = new Date()
      const now = date.toISOString()

      const startDate = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-')

      const packageId = crypto.randomUUID()

      const mappings = template.goals.map(goal => ({
        templateId: goal.id,
        id: crypto.randomUUID(),
      }))

      const newGoals: Goal[] = template.goals.map(
        (goal, index) => ({
          id: mappings[index].id,
          userId,
          packageId,
          title: goal.title,
          description: goal.description,
          category: goal.category,
          trackingType:
            goal.trackingType as Goal['trackingType'],
          target: goal.target,
          unit: goal.unit,
          frequency:
            goal.frequency as Goal['frequency'],
          weight: goal.weight,
          icon: goal.icon,
          color: template.color,
          startDate,
          endDate: null,
          isActive: true,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        })
      )

      await offlineDb.goals.bulkPut(
        newGoals.map(goal => ({
          userId,
          id: goal.id,
          data: goal,
        }))
      )

      await offlineDb.responses.put({
        userId,
        key: '/goals',
        data: {
          success: true,
          goals: [...newGoals, ...existingGoals],
        },
        updatedAt: Date.now(),
      })

      for (const goal of newGoals) {
        await offlineDb.responses.put({
          userId,
          key: `/goals/${goal.id}`,
          data: {
            success: true,
            goal,
          },
          updatedAt: Date.now(),
        })
      }

      await offlineDb.responses.put({
        userId,
        key: '/packages',
        data: {
          ...libraryData,
          packages: libraryData.packages.map(item =>
            item.id === templateId
              ? { ...item, isAdopted: true }
              : item
          ),
        },
        updatedAt: Date.now(),
      })

      await offlineDb.responses.put({
        userId,
        key: `/packages/${templateId}`,
        data: {
          success: true,
          package: {
            ...template,
            isAdopted: true,
          },
        },
        updatedAt: Date.now(),
      })

      const pending = await offlineDb.syncQueue
        .where('userId')
        .equals(userId)
        .toArray()

      const createdAt = Math.max(
        Date.now(),
        ...pending.map(item => item.createdAt + 1)
      )

      await offlineDb.syncQueue.add({
        id: crypto.randomUUID(),
        userId,
        entity: 'package',
        entityId: packageId,
        method: 'POST',
        path: `/packages/${templateId}/adopt`,
        payload: {
          id: packageId,
          startDate,
          goals: mappings,
        },
        createdAt,
        attempts: 0,
      })

      console.info(
        'GoalFlow queued offline package:',
        template.name
      )

      return {
        success: true,
        pendingSync: true,
        message: 'Package adopted successfully',
        package: {
          id: packageId,
          templateId,
          name: template.name,
          goalsCreated: newGoals.length,
        },
      }
    }
  )
}
