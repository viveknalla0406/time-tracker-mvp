'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { BookOpen } from 'lucide-react'

export default function ReflectionPage({ params }: { params: { date: string } }) {
  const [loading, setLoading] = useState(false)
  const [existingReflection, setExistingReflection] = useState<any>(null)
  const [formData, setFormData] = useState({
    day_summary: '',
    rating_1_10: 5,
    highlights: '',
    improvements: '',
    gratitude: '',
  })

  const router = useRouter()
  const supabase = createClient()
  const date = params.date

  useEffect(() => {
    loadReflection()
  }, [date])

  const loadReflection = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('daily_reflections')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', date)
      .maybeSingle()

    if (data) {
      setExistingReflection(data)
      setFormData({
        day_summary: data.day_summary || '',
        rating_1_10: data.rating_1_10,
        highlights: data.highlights || '',
        improvements: data.improvements || '',
        gratitude: data.gratitude || '',
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const payload = {
      user_id: user.id,
      date,
      ...formData,
    }

    let error
    if (existingReflection) {
      const result = await supabase
        .from('daily_reflections')
        .update(formData)
        .eq('id', existingReflection.id)
      error = result.error
    } else {
      const result = await supabase
        .from('daily_reflections')
        .insert(payload)
      error = result.error
    }

    setLoading(false)

    if (!error) {
      router.push('/dashboard')
    }
  }

  return (
    <div className="container max-w-3xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Daily Reflection
          </CardTitle>
          <CardDescription>
            Reflect on your day: {date}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="summary">Day Summary</Label>
              <Textarea
                id="summary"
                placeholder="How was your day overall?"
                value={formData.day_summary}
                onChange={(e) => setFormData({ ...formData, day_summary: e.target.value })}
                rows={4}
                className="mt-2"
              />
            </div>

            <div>
              <Label>Rate Your Day: {formData.rating_1_10}/10</Label>
              <Slider
                value={[formData.rating_1_10]}
                onValueChange={(value) => setFormData({ ...formData, rating_1_10: value[0] })}
                min={1}
                max={10}
                step={1}
                className="mt-3"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Terrible</span>
                <span>Great</span>
              </div>
            </div>

            <div>
              <Label htmlFor="highlights">Highlights</Label>
              <Textarea
                id="highlights"
                placeholder="What went well today?"
                value={formData.highlights}
                onChange={(e) => setFormData({ ...formData, highlights: e.target.value })}
                rows={3}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="improvements">Areas for Improvement</Label>
              <Textarea
                id="improvements"
                placeholder="What could have been better?"
                value={formData.improvements}
                onChange={(e) => setFormData({ ...formData, improvements: e.target.value })}
                rows={3}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="gratitude">Gratitude</Label>
              <Textarea
                id="gratitude"
                placeholder="What are you grateful for today?"
                value={formData.gratitude}
                onChange={(e) => setFormData({ ...formData, gratitude: e.target.value })}
                rows={3}
                className="mt-2"
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Saving...' : existingReflection ? 'Update Reflection' : 'Save Reflection'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
