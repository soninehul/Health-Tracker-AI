export type GoalType =
  | 'lose_weight'
  | 'gain_muscle'
  | 'recomp'
  | 'maintain'
  | 'general_wellness'

export interface User {
  id: string
  email: string
  full_name: string | null
  created_at: string
}

export interface HealthMetric {
  id: string
  entry_date: string
  weight_kg: number | null
  calories: number | null
  sleep_hours: number | null
  steps: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface HealthGoal {
  id: string
  goal_type: GoalType
  title: string
  description: string | null
  is_active: boolean
  created_at: string
}

export interface BlogEntry {
  id: string
  title: string
  content: string
  entry_date: string
  created_at: string
  updated_at: string
}

export interface DashboardStats {
  latest_weight_kg: number | null
  latest_calories: number | null
  latest_sleep_hours: number | null
  latest_steps: number | null
  last_metric_date: string | null
  active_goal_title: string | null
  active_goal_type: GoalType | null
  entries_last_7_days: number
}

export interface WeeklyInsight {
  id: string
  week_start: string
  summary: string
  guidelines: string
  generated_at: string
}
