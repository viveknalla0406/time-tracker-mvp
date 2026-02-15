'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, X } from 'lucide-react'

const PRESET_GOALS = [
  { title: 'Exercise daily', target_type: 'daily', target_value: 30, priority: 4 },
  { title: 'Read books', target_type: 'weekly', target_value: 7, priority: 3 },
  { title: 'Learn a new skill', target_type: 'weekly', target_value: 5, priority: 3 },
  { title: 'Work on side project', target_type: 'weekly', target_value: 10, priority: 4 },
  { title: 'Meditate', target_type: 'daily', target_value: 15, priority: 5 },
  { title: 'Connect with friends', target_type: 'weekly', target_value: 2, priority: 3 },
]

export default function OnboardingGoalsPage() {
  const [selectedGoals, setSelectedGoals] = useState<typeof PRESET_GOALS>([])
  const [customGoal, setCustomGoal] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const toggleGoal = (goal: typeof PRESET_GOALS[0]) => {
    setSelectedGoals((prev) => {
      const exists = prev.find((g) => g.title === goal.title)
      if (exists) {
        return prev.filter((g) => g.title !== goal.title)
      }
      return [...prev, goal]
    })
  }

  const addCustomGoal = () => {
    if (customGoal.trim()) {
      setSelectedGoals((prev) => [
        ...prev,
        {
          title: customGoal.trim(),
          target_type: 'weekly',
          target_value: 5,
          priority: 3,
        },
      ])
      setCustomGoal('')
    }
  }

  const removeGoal = (title: string) => {
    setSelectedGoals((prev) => prev.filter((g) => g.title !== title))
  }

  const handleContinue = async () => {
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const goalsToInsert = selectedGoals.map(goal => ({
      ...goal,
      user_id: user.id,
    }))

    const { error } = await supabase
      .from('goals')
      .insert(goalsToInsert)

    if (error) {
      console.error('Error saving goals:', error)
    }

    setLoading(false)
    router.push('/onboarding/categories')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-3xl mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Set Your Goals</CardTitle>
            <CardDescription>
              Choose preset goals or add your own. You can modify these later.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="text-sm font-medium mb-3">Preset Goals</h3>
              <div className="flex flex-wrap gap-2">
                {PRESET_GOALS.map((goal) => {
                  const isSelected = selectedGoals.some((g) => g.title === goal.title)
                  return (
                    <Badge
                      key={goal.title}
                      variant={isSelected ? 'default' : 'outline'}
                      className="cursor-pointer px-4 py-2"
                      onClick={() => toggleGoal(goal)}
                    >
                      {goal.title}
                    </Badge>
                  )
                })}
              </div>
            </div>

            <div>
              <Label htmlFor="custom">Add Custom Goal</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  id="custom"
                  placeholder="e.g., Practice guitar"
                  value={customGoal}
                  onChange={(e) => setCustomGoal(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustomGoal()}
                />
                <Button onClick={addCustomGoal} size="icon">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {selectedGoals.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Your Selected Goals</h3>
                <div className="space-y-2">
                  {selectedGoals.map((goal) => (
                    <div
                      key={goal.title}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{goal.title}</p>
                        <p className="text-sm text-slate-600">
                          {goal.target_value} hours per {goal.target_type}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeGoal(goal.title)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard')}
                disabled={loading}
              >
                Skip
              </Button>
              <Button
                onClick={handleContinue}
                disabled={loading || selectedGoals.length === 0}
                className="flex-1"
              >
                {loading ? 'Saving...' : 'Continue'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
