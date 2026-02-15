import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { subDays, format } from 'date-fns'

function getSupabaseClient(req: NextRequest) {
  const cookieStore = cookies()
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      storage: {
        getItem: async (key: string) => {
          const cookie = cookieStore.get(key)
          return cookie?.value ?? null
        },
        setItem: async (key: string, value: string) => {
          cookieStore.set(key, value)
        },
        removeItem: async (key: string) => {
          cookieStore.delete(key)
        },
      },
    },
  })
}

export async function POST(req: NextRequest) {
  const supabase = getSupabaseClient(req)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const endDate = new Date()
  const startDate = subDays(endDate, 7)

  const [entriesResult, goalsResult, reflectionsResult] = await Promise.all([
    supabase
      .from('time_entries')
      .select('*')
      .eq('user_id', user.id)
      .gte('start_time', startDate.toISOString())
      .lte('start_time', endDate.toISOString()),
    supabase
      .from('goals')
      .select('*')
      .eq('user_id', user.id),
    supabase
      .from('daily_reflections')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', format(startDate, 'yyyy-MM-dd'))
      .lte('date', format(endDate, 'yyyy-MM-dd')),
  ])

  const entries = entriesResult.data || []
  const goals = goalsResult.data || []
  const reflections = reflectionsResult.data || []

  if (entries.length === 0) {
    const onboardingReport = {
      type: 'onboarding',
      message: 'Welcome to Roozi!',
      tips: [
        'Start by setting up your goals in the onboarding section',
        'Track your first activity to see your progress',
        'Add a daily reflection to document your thoughts',
        'Check back after a week to see your first AI-generated insights',
      ],
      next_steps: [
        'Visit /onboarding/goals to set your goals',
        'Visit /track to log your first time entry',
        'Visit /reflection to add daily reflections',
      ],
    }

    const { data: savedReport } = await supabase
      .from('ai_reports')
      .insert({
        user_id: user.id,
        period_start: format(startDate, 'yyyy-MM-dd'),
        period_end: format(endDate, 'yyyy-MM-dd'),
        json_report: onboardingReport,
      })
      .select()
      .single()

    return NextResponse.json(onboardingReport)
  }

  const totalMinutes = entries.reduce((sum, entry) => sum + entry.duration_minutes, 0)
  const categoryBreakdown: { [key: string]: number } = {}
  const moodDistribution: { [key: string]: number } = {}

  entries.forEach(entry => {
    const category = entry.category || 'Uncategorized'
    categoryBreakdown[category] = (categoryBreakdown[category] || 0) + entry.duration_minutes

    if (entry.mood) {
      moodDistribution[entry.mood] = (moodDistribution[entry.mood] || 0) + 1
    }
  })

  const averageRating = reflections.length > 0
    ? reflections.reduce((sum, r) => sum + r.rating_1_10, 0) / reflections.length
    : null

  const topActivities = Object.entries(categoryBreakdown)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([category, minutes]) => ({
      category,
      hours: parseFloat((minutes / 60).toFixed(1)),
      percentage: parseFloat(((minutes / totalMinutes) * 100).toFixed(1)),
    }))

  const insights = []

  if (totalMinutes > 0) {
    insights.push(`You tracked ${(totalMinutes / 60).toFixed(1)} hours this week across ${entries.length} activities.`)
  }

  if (topActivities.length > 0) {
    insights.push(`Your top activity was ${topActivities[0].category} with ${topActivities[0].hours} hours.`)
  }

  if (averageRating) {
    insights.push(`Your average daily rating was ${averageRating.toFixed(1)}/10.`)
  }

  if (reflections.length > 0) {
    insights.push(`You completed ${reflections.length} daily reflections this week.`)
  }

  const goalProgress = goals.map(goal => {
    const goalCategory = goal.title.toLowerCase()
    const relevantEntries = entries.filter(e =>
      e.activity_title.toLowerCase().includes(goalCategory) ||
      e.category.toLowerCase().includes(goalCategory)
    )
    const totalHours = relevantEntries.reduce((sum, e) => sum + e.duration_minutes, 0) / 60

    return {
      goal: goal.title,
      target: goal.target_value,
      actual: parseFloat(totalHours.toFixed(1)),
      progress: parseFloat(((totalHours / goal.target_value) * 100).toFixed(1)),
    }
  })

  const recommendations = []

  if (entries.length < 7) {
    recommendations.push('Try to track at least one activity each day for more accurate insights.')
  }

  if (reflections.length < 7) {
    recommendations.push('Add daily reflections to better understand your productivity patterns.')
  }

  if (Object.keys(categoryBreakdown).length < 3) {
    recommendations.push('Consider diversifying your activities across more categories.')
  }

  const report = {
    type: 'weekly_report',
    period: {
      start: format(startDate, 'yyyy-MM-dd'),
      end: format(endDate, 'yyyy-MM-dd'),
    },
    summary: {
      total_hours: parseFloat((totalMinutes / 60).toFixed(1)),
      total_entries: entries.length,
      reflections_count: reflections.length,
      average_rating: averageRating ? parseFloat(averageRating.toFixed(1)) : null,
    },
    top_activities: topActivities,
    goal_progress: goalProgress,
    insights,
    recommendations,
    category_breakdown: Object.entries(categoryBreakdown).map(([category, minutes]) => ({
      category,
      hours: parseFloat((minutes / 60).toFixed(1)),
      percentage: parseFloat(((minutes / totalMinutes) * 100).toFixed(1)),
    })),
    mood_distribution: Object.entries(moodDistribution).map(([mood, count]) => ({
      mood,
      count,
    })),
  }

  const { data: savedReport } = await supabase
    .from('ai_reports')
    .insert({
      user_id: user.id,
      period_start: format(startDate, 'yyyy-MM-dd'),
      period_end: format(endDate, 'yyyy-MM-dd'),
      json_report: report,
    })
    .select()
    .single()

  return NextResponse.json(report)
}
