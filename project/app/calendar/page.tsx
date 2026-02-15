'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react'
import { TimeEntry } from '@/lib/types/database'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns'
import { useRouter } from 'next/navigation'

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadMonthEntries()
  }, [currentMonth])

  const loadMonthEntries = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const start = startOfMonth(currentMonth)
    const end = endOfMonth(currentMonth)

    const { data } = await supabase
      .from('time_entries')
      .select('*')
      .eq('user_id', user.id)
      .gte('start_time', start.toISOString())
      .lte('start_time', end.toISOString())

    if (data) {
      setEntries(data)
    }

    setLoading(false)
  }

  const getDayTotal = (day: Date) => {
    const dayStr = format(day, 'yyyy-MM-dd')
    return entries
      .filter(entry => entry.start_time.startsWith(dayStr))
      .reduce((sum, entry) => sum + entry.duration_minutes, 0)
  }

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  })

  const firstDayOfWeek = startOfMonth(currentMonth).getDay()
  const emptyDays = Array(firstDayOfWeek).fill(null)

  const handleDayClick = (day: Date) => {
    router.push(`/reflection/${format(day, 'yyyy-MM-dd')}`)
  }

  return (
    <div className="container max-w-5xl mx-auto p-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Calendar View
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-medium min-w-[150px] text-center">
                {format(currentMonth, 'MMMM yyyy')}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8">Loading...</p>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="text-center font-medium text-sm py-2 text-muted-foreground">
                  {day}
                </div>
              ))}

              {emptyDays.map((_, index) => (
                <div key={`empty-${index}`} />
              ))}

              {days.map(day => {
                const total = getDayTotal(day)
                const isToday = isSameDay(day, new Date())
                const hasEntries = total > 0

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => handleDayClick(day)}
                    className={`
                      aspect-square p-2 rounded-lg border transition-colors
                      ${isToday ? 'border-primary bg-primary/5' : 'border-border'}
                      ${hasEntries ? 'bg-slate-50 hover:bg-slate-100' : 'hover:bg-slate-50'}
                      ${!isSameMonth(day, currentMonth) ? 'opacity-50' : ''}
                    `}
                  >
                    <div className="text-sm font-medium">
                      {format(day, 'd')}
                    </div>
                    {hasEntries && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {Math.floor(total / 60)}h {total % 60}m
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          <div className="mt-6 p-4 bg-slate-50 rounded-lg">
            <h3 className="font-medium mb-2">Legend</h3>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>• Click any day to add a reflection</p>
              <p>• Days with time entries show total hours</p>
              <p>• Today is highlighted with a blue border</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
