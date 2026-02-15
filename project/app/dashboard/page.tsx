'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Clock, TrendingUp, Target } from 'lucide-react'
import { TimeEntry } from '@/lib/types/database'
import { format, subDays, startOfDay, endOfDay } from 'date-fns'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658']

export default function DashboardPage() {
  const [todayTotal, setTodayTotal] = useState(0)
  const [weeklyData, setWeeklyData] = useState<any[]>([])
  const [categoryData, setCategoryData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const today = new Date()
    const sevenDaysAgo = subDays(today, 6)

    const { data: entries } = await supabase
      .from('time_entries')
      .select('*')
      .eq('user_id', user.id)
      .gte('start_time', sevenDaysAgo.toISOString())
      .order('start_time', { ascending: true })

    if (entries) {
      calculateTodayTotal(entries as TimeEntry[])
      calculateWeeklyData(entries as TimeEntry[])
      calculateCategoryBreakdown(entries as TimeEntry[])
    }

    setLoading(false)
  }

  const calculateTodayTotal = (entries: TimeEntry[]) => {
    const today = format(new Date(), 'yyyy-MM-dd')
    const todayEntries = entries.filter(entry =>
      entry.start_time.startsWith(today)
    )
    const total = todayEntries.reduce((sum, entry) => sum + entry.duration_minutes, 0)
    setTodayTotal(total)
  }

  const calculateWeeklyData = (entries: TimeEntry[]) => {
    const dailyTotals: { [key: string]: number } = {}

    for (let i = 6; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd')
      dailyTotals[date] = 0
    }

    entries.forEach(entry => {
      const date = entry.start_time.split('T')[0]
      if (dailyTotals.hasOwnProperty(date)) {
        dailyTotals[date] += entry.duration_minutes
      }
    })

    const chartData = Object.entries(dailyTotals).map(([date, minutes]) => ({
      date: format(new Date(date), 'EEE'),
      hours: parseFloat((minutes / 60).toFixed(1)),
      minutes,
    }))

    setWeeklyData(chartData)
  }

  const calculateCategoryBreakdown = (entries: TimeEntry[]) => {
    const categoryTotals: { [key: string]: number } = {}

    entries.forEach(entry => {
      const category = entry.category || 'Uncategorized'
      categoryTotals[category] = (categoryTotals[category] || 0) + entry.duration_minutes
    })

    const chartData = Object.entries(categoryTotals)
      .map(([name, minutes]) => ({
        name,
        value: minutes,
        hours: parseFloat((minutes / 60).toFixed(1)),
      }))
      .sort((a, b) => b.value - a.value)

    setCategoryData(chartData)
  }

  if (loading) {
    return (
      <div className="container max-w-6xl mx-auto p-4">
        <p className="text-center py-8">Loading...</p>
      </div>
    )
  }

  return (
    <div className="container max-w-6xl mx-auto p-4 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Your time tracking overview</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s Total</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.floor(todayTotal / 60)}h {todayTotal % 60}m
            </div>
            <p className="text-xs text-muted-foreground">
              {todayTotal} minutes tracked
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Average</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {weeklyData.length > 0
                ? (weeklyData.reduce((sum, day) => sum + day.hours, 0) / weeklyData.length).toFixed(1)
                : 0}h
            </div>
            <p className="text-xs text-muted-foreground">
              per day this week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categoryData.length}</div>
            <p className="text-xs text-muted-foreground">
              active categories
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Last 7 Days</CardTitle>
            <CardDescription>Daily time tracked in hours</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="hours" fill="#0088FE" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <CardDescription>Time distribution by category</CardDescription>
          </CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data to display yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {categoryData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Category Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {categoryData.map((category, index) => (
                <div key={category.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="font-medium">{category.name}</span>
                  </div>
                  <span className="text-muted-foreground">
                    {category.hours}h ({category.value} min)
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
