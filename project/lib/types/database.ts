export interface Goal {
  id: string
  user_id: string
  title: string
  target_type: string
  target_value: number
  priority: number
  created_at: string
}

export interface TimeEntry {
  id: string
  user_id: string
  start_time: string
  end_time: string | null
  duration_minutes: number
  activity_title: string
  category: string
  mood: string | null
  notes: string | null
  source: string
  created_at: string
}

export interface DailyReflection {
  id: string
  user_id: string
  date: string
  day_summary: string | null
  rating_1_10: number
  highlights: string | null
  improvements: string | null
  gratitude: string | null
  created_at: string
}

export interface AIReport {
  id: string
  user_id: string
  period_start: string
  period_end: string
  json_report: Record<string, any>
  created_at: string
}

export interface UserSettings {
  user_id: string
  selected_categories: string[]
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}
