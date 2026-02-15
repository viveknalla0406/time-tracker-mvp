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

  const { message } = await req.json()

  if (!message) {
    return NextResponse.json({ error: 'Message is required' }, { status: 400 })
  }

  const endDate = new Date()
  const startDate = subDays(endDate, 7)

  const [entriesResult, goalsResult, reflectionsResult] = await Promise.all([
    supabase
      .from('time_entries')
      .select('*')
      .eq('user_id', user.id)
      .gte('start_time', startDate.toISOString())
      .lte('start_time', endDate.toISOString())
      .order('start_time', { ascending: false })
      .limit(20),
    supabase
      .from('goals')
      .select('*')
      .eq('user_id', user.id),
    supabase
      .from('daily_reflections')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', format(startDate, 'yyyy-MM-dd'))
      .lte('date', format(endDate, 'yyyy-MM-dd'))
      .order('date', { ascending: false })
      .limit(7),
  ])

  const entries = entriesResult.data || []
  const goals = goalsResult.data || []
  const reflections = reflectionsResult.data || []

  const context = {
    recent_entries: entries.slice(0, 10).map(e => ({
      activity: e.activity_title,
      category: e.category,
      duration_minutes: e.duration_minutes,
      mood: e.mood,
      date: e.start_time.split('T')[0],
    })),
    goals: goals.map(g => ({
      title: g.title,
      target_type: g.target_type,
      target_value: g.target_value,
    })),
    recent_reflections: reflections.map(r => ({
      date: r.date,
      rating: r.rating_1_10,
      summary: r.day_summary?.substring(0, 100),
    })),
  }

  let response = ''

  const lowerMessage = message.toLowerCase()

  if (lowerMessage.includes('goal') || lowerMessage.includes('target')) {
    if (goals.length === 0) {
      response = "You haven't set any goals yet. Visit the goals page to set some targets for yourself!"
    } else {
      response = `You have ${goals.length} active goals: ${goals.map(g => g.title).join(', ')}. Keep tracking your time to see how you're progressing toward these goals!`
    }
  } else if (lowerMessage.includes('track') || lowerMessage.includes('time') || lowerMessage.includes('hour')) {
    if (entries.length === 0) {
      response = "You haven't tracked any time this week. Start by logging your first activity in the Track page!"
    } else {
      const totalHours = entries.reduce((sum, e) => sum + e.duration_minutes, 0) / 60
      response = `This week, you've tracked ${totalHours.toFixed(1)} hours across ${entries.length} activities. Your most recent activity was "${entries[0].activity_title}" for ${entries[0].duration_minutes} minutes.`
    }
  } else if (lowerMessage.includes('reflect') || lowerMessage.includes('mood') || lowerMessage.includes('feel')) {
    if (reflections.length === 0) {
      response = "You haven't added any reflections yet. Daily reflections help you understand your patterns better!"
    } else {
      const avgRating = reflections.reduce((sum, r) => sum + r.rating_1_10, 0) / reflections.length
      response = `You've completed ${reflections.length} reflections this week with an average rating of ${avgRating.toFixed(1)}/10. ${avgRating >= 7 ? "You're doing great!" : "Consider what might help improve your daily satisfaction."}`
    }
  } else if (lowerMessage.includes('category') || lowerMessage.includes('activities')) {
    const categories = Array.from(new Set(entries.map(e => e.category).filter(Boolean)))
    if (categories.length === 0) {
      response = "You haven't categorized your activities yet. Categories help you understand how you're spending your time!"
    } else {
      response = `You've tracked activities in ${categories.length} categories: ${categories.join(', ')}. This diversity helps maintain a balanced lifestyle!`
    }
  } else if (lowerMessage.includes('help') || lowerMessage.includes('what can')) {
    response = "I can help you with:\n- Understanding your goals and progress\n- Reviewing your time tracking patterns\n- Analyzing your reflections and mood\n- Explaining your activity categories\n- Providing insights about your productivity\n\nJust ask me about any of these topics!"
  } else {
    response = `Based on your recent activity, you've been tracking ${entries.length} activities this week. ${goals.length > 0 ? `You're working toward ${goals.length} goals.` : 'Consider setting some goals to stay motivated!'} ${reflections.length > 0 ? `Your recent reflections show you're maintaining good self-awareness.` : 'Try adding daily reflections to track your progress better!'}`
  }

  return NextResponse.json({
    message: response,
    context_used: {
      entries_count: entries.length,
      goals_count: goals.length,
      reflections_count: reflections.length,
    },
  })
}
