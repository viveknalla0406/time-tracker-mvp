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

const PRESET_CATEGORIES = [
  'Work',
  'Exercise',
  'Learning',
  'Reading',
  'Creative',
  'Social',
  'Health',
  'Hobby',
  'Family',
  'Rest',
  'Entertainment',
  'Chores',
]

export default function OnboardingCategoriesPage() {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [customCategory, setCustomCategory] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const toggleCategory = (category: string) => {
    setSelectedCategories((prev) => {
      if (prev.includes(category)) {
        return prev.filter((c) => c !== category)
      }
      return [...prev, category]
    })
  }

  const addCustomCategory = () => {
    if (customCategory.trim() && !selectedCategories.includes(customCategory.trim())) {
      setSelectedCategories((prev) => [...prev, customCategory.trim()])
      setCustomCategory('')
    }
  }

  const removeCategory = (category: string) => {
    setSelectedCategories((prev) => prev.filter((c) => c !== category))
  }

  const handleFinish = async () => {
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const { error } = await supabase
      .from('user_settings')
      .upsert({
        user_id: user.id,
        selected_categories: selectedCategories,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      })

    if (error) {
      console.error('Error saving categories:', error)
    }

    setLoading(false)
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-3xl mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Choose Your Categories</CardTitle>
            <CardDescription>
              Select categories to organize your time tracking. You can add or remove these later.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="text-sm font-medium mb-3">Preset Categories</h3>
              <div className="flex flex-wrap gap-2">
                {PRESET_CATEGORIES.map((category) => {
                  const isSelected = selectedCategories.includes(category)
                  return (
                    <Badge
                      key={category}
                      variant={isSelected ? 'default' : 'outline'}
                      className="cursor-pointer px-4 py-2"
                      onClick={() => toggleCategory(category)}
                    >
                      {category}
                    </Badge>
                  )
                })}
              </div>
            </div>

            <div>
              <Label htmlFor="custom">Add Custom Category</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  id="custom"
                  placeholder="e.g., Meditation"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustomCategory()}
                />
                <Button onClick={addCustomCategory} size="icon">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {selectedCategories.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Your Selected Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedCategories.map((category) => (
                    <Badge
                      key={category}
                      variant="secondary"
                      className="px-3 py-1.5"
                    >
                      {category}
                      <button
                        onClick={() => removeCategory(category)}
                        className="ml-2 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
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
                onClick={handleFinish}
                disabled={loading || selectedCategories.length === 0}
                className="flex-1"
              >
                {loading ? 'Saving...' : 'Finish Setup'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
