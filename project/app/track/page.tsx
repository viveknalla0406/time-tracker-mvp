'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Clock, Trash2 } from 'lucide-react'
import { TimeEntry } from '@/lib/types/database'
import { format } from 'date-fns'

const MOODS = ['Great', 'Good', 'Okay', 'Bad', 'Terrible']

export default function TrackPage() {
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    activity_title: '',
    duration_minutes: '',
    category: '',
    mood: '',
    notes: '',
  })

  const supabase = createClient()

  useEffect(() => {
    loadCategories()
    loadTodayEntries()
  }, [])

  const loadCategories = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('user_settings')
      .select('selected_categories')
      .eq('user_id', user.id)
      .single()

    if (data?.selected_categories) {
      setCategories(data.selected_categories)
    }
  }

  const loadTodayEntries = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('time_entries')
      .select('*')
      .eq('user_id', user.id)
      .gte('start_time', `${today}T00:00:00`)
      .lte('start_time', `${today}T23:59:59`)
      .order('created_at', { ascending: false })

    if (data) {
      setEntries(data)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const now = new Date()
    const startTime = new Date(now.getTime() - parseInt(formData.duration_minutes) * 60000)

    const { error } = await supabase
      .from('time_entries')
      .insert({
        user_id: user.id,
        activity_title: formData.activity_title,
        duration_minutes: parseInt(formData.duration_minutes),
        start_time: startTime.toISOString(),
        end_time: now.toISOString(),
        category: formData.category,
        mood: formData.mood || null,
        notes: formData.notes || null,
        source: 'manual',
      })

    if (!error) {
      setFormData({
        activity_title: '',
        duration_minutes: '',
        category: '',
        mood: '',
        notes: '',
      })
      loadTodayEntries()
    }

    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    await supabase
      .from('time_entries')
      .delete()
      .eq('id', id)

    loadTodayEntries()
  }

  const todayTotal = entries.reduce((sum, entry) => sum + entry.duration_minutes, 0)

  return (
    <div className="container max-w-4xl mx-auto p-4 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Track Your Time
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="activity">Activity</Label>
              <Input
                id="activity"
                placeholder="What did you do?"
                value={formData.activity_title}
                onChange={(e) => setFormData({ ...formData, activity_title: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  placeholder="30"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                  required
                  min="1"
                />
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="mood">Mood (optional)</Label>
              <Select
                value={formData.mood}
                onValueChange={(value) => setFormData({ ...formData, mood: value })}
              >
                <SelectTrigger id="mood">
                  <SelectValue placeholder="How did you feel?" />
                </SelectTrigger>
                <SelectContent>
                  {MOODS.map((mood) => (
                    <SelectItem key={mood} value={mood}>
                      {mood}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Any additional details..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Saving...' : 'Add Entry'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Today&apos;s Entries</span>
            <span className="text-sm font-normal text-muted-foreground">
              Total: {Math.floor(todayTotal / 60)}h {todayTotal % 60}m
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No entries yet today. Start tracking!
            </p>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{entry.activity_title}</h4>
                    <div className="flex gap-3 mt-1 text-sm text-muted-foreground">
                      <span>{entry.duration_minutes} min</span>
                      {entry.category && <span>• {entry.category}</span>}
                      {entry.mood && <span>• {entry.mood}</span>}
                    </div>
                    {entry.notes && (
                      <p className="text-sm text-muted-foreground mt-2">{entry.notes}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(entry.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
