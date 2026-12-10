export interface PackageGoal {
  id: string
  title: string
  description: string | null
  category: string
  trackingType: string
  target: number
  unit: string | null
  frequency: string
  weight: number
  icon: string | null
  displayOrder: number
}

export interface GoalPackage {
  id: string
  name: string
  description: string | null
  category: string
  icon: string | null
  color: string | null
  goalCount: number
  isAdopted: boolean
}

export interface PackageDetails extends GoalPackage {
  goals: PackageGoal[]
}

export interface AdoptedPackage {
  id: string
  templateId: string
  name: string
  goalsCreated: number
}

export interface PackageAdoptionInput {
  id: string
  startDate: string
  goals: {
    templateId: string
    id: string
  }[]
}
