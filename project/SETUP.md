# Roozi Setup & Verification Guide

## ✅ Route Verification

All routes have been created and compiled successfully:

### Pages
- ✅ `/` - Home (redirects to dashboard or login)
- ✅ `/login` - Email OTP authentication
- ✅ `/dashboard` - Main dashboard with charts
- ✅ `/track` - Time tracking page
- ✅ `/calendar` - Calendar view
- ✅ `/reflection/[date]` - Daily reflection form
- ✅ `/onboarding/goals` - Goal setup
- ✅ `/onboarding/categories` - Category selection

### API Routes
- ✅ `GET /api/time-entries` - List time entries
- ✅ `POST /api/time-entries` - Create time entry
- ✅ `PUT /api/time-entries` - Update time entry
- ✅ `DELETE /api/time-entries?id=<id>` - Delete time entry
- ✅ `GET /api/goals` - List goals
- ✅ `POST /api/goals` - Create goal
- ✅ `PUT /api/goals` - Update goal
- ✅ `DELETE /api/goals?id=<id>` - Delete goal
- ✅ `GET /api/reflections` - List reflections
- ✅ `POST /api/reflections` - Create reflection
- ✅ `PUT /api/reflections` - Update reflection
- ✅ `DELETE /api/reflections?id=<id>` - Delete reflection
- ✅ `POST /api/ai/report` - Generate weekly AI report
- ✅ `POST /api/ai/chat` - Chat with AI about your data

## 🗄️ Complete Database SQL + RLS Policies

Run this SQL in your Supabase SQL Editor:

```sql
-- =============================================================================
-- ROOZI DATABASE SCHEMA
-- Complete SQL for tables + Row Level Security policies
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. GOALS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  target_type text DEFAULT 'weekly',
  target_value numeric DEFAULT 0,
  priority int DEFAULT 3,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own goals"
  ON goals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own goals"
  ON goals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
  ON goals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
  ON goals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);

-- -----------------------------------------------------------------------------
-- 2. TIME ENTRIES TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  start_time timestamptz NOT NULL,
  end_time timestamptz,
  duration_minutes int NOT NULL,
  activity_title text NOT NULL,
  category text DEFAULT '',
  mood text,
  notes text,
  source text DEFAULT 'manual',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own time entries"
  ON time_entries FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own time entries"
  ON time_entries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own time entries"
  ON time_entries FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own time entries"
  ON time_entries FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_time_entries_user_id ON time_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_start_time ON time_entries(start_time);

-- -----------------------------------------------------------------------------
-- 3. DAILY REFLECTIONS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_reflections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  day_summary text,
  rating_1_10 int CHECK (rating_1_10 >= 1 AND rating_1_10 <= 10),
  highlights text,
  improvements text,
  gratitude text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, date)
);

ALTER TABLE daily_reflections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reflections"
  ON daily_reflections FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reflections"
  ON daily_reflections FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reflections"
  ON daily_reflections FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own reflections"
  ON daily_reflections FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_daily_reflections_user_id ON daily_reflections(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_reflections_date ON daily_reflections(date);

-- -----------------------------------------------------------------------------
-- 4. AI REPORTS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  json_report jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own AI reports"
  ON ai_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own AI reports"
  ON ai_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own AI reports"
  ON ai_reports FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own AI reports"
  ON ai_reports FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_ai_reports_user_id ON ai_reports(user_id);

-- -----------------------------------------------------------------------------
-- 5. USER SETTINGS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  selected_categories text[] DEFAULT ARRAY[]::text[],
  onboarding_completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings"
  ON user_settings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings"
  ON user_settings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings"
  ON user_settings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own settings"
  ON user_settings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
```

## 🌱 Seed Data for Local Testing

After signing up with your test email, run these queries in Supabase SQL Editor (replace `YOUR_USER_ID` with your actual user ID from `auth.users`):

```sql
-- Get your user ID first:
SELECT id, email FROM auth.users;

-- Then use that ID below (replace 'YOUR_USER_ID' with actual UUID)

-- 1. Add sample goals
INSERT INTO goals (user_id, title, target_type, target_value, priority) VALUES
  ('YOUR_USER_ID', 'Exercise daily', 'daily', 30, 5),
  ('YOUR_USER_ID', 'Read books', 'weekly', 7, 4),
  ('YOUR_USER_ID', 'Work on side project', 'weekly', 10, 3);

-- 2. Add user categories
INSERT INTO user_settings (user_id, selected_categories, onboarding_completed) VALUES
  ('YOUR_USER_ID', ARRAY['Work', 'Exercise', 'Learning', 'Reading', 'Social'], true)
ON CONFLICT (user_id) DO UPDATE SET
  selected_categories = ARRAY['Work', 'Exercise', 'Learning', 'Reading', 'Social'],
  onboarding_completed = true;

-- 3. Add sample time entries for the past week
INSERT INTO time_entries (user_id, start_time, end_time, duration_minutes, activity_title, category, mood, source) VALUES
  ('YOUR_USER_ID', NOW() - INTERVAL '1 hour', NOW(), 60, 'Morning workout', 'Exercise', 'Great', 'manual'),
  ('YOUR_USER_ID', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '2 hours', 60, 'Read technical book', 'Learning', 'Good', 'manual'),
  ('YOUR_USER_ID', NOW() - INTERVAL '5 hours', NOW() - INTERVAL '3 hours', 120, 'Team meeting', 'Work', 'Okay', 'manual'),
  ('YOUR_USER_ID', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '90 minutes', 90, 'Coding session', 'Work', 'Great', 'manual'),
  ('YOUR_USER_ID', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '45 minutes', 45, 'Evening run', 'Exercise', 'Great', 'manual'),
  ('YOUR_USER_ID', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days' + INTERVAL '120 minutes', 120, 'Learn new framework', 'Learning', 'Good', 'manual');

-- 4. Add sample daily reflections
INSERT INTO daily_reflections (user_id, date, day_summary, rating_1_10, highlights, improvements, gratitude) VALUES
  ('YOUR_USER_ID', CURRENT_DATE, 'Productive day with good focus', 8, 'Completed major project milestone', 'Could have taken more breaks', 'Grateful for supportive team'),
  ('YOUR_USER_ID', CURRENT_DATE - 1, 'Balanced day with exercise and work', 7, 'Great workout session', 'Need to improve time management', 'Grateful for good health'),
  ('YOUR_USER_ID', CURRENT_DATE - 2, 'Learning-focused day', 9, 'Learned new concepts effectively', 'Should document learnings better', 'Grateful for learning resources');
```

## 🧪 Testing the App

### 1. Authentication Flow
1. Go to `/login`
2. Enter your email
3. Check your email for the OTP code
4. Enter the code to log in
5. You'll be redirected to `/dashboard`

### 2. Onboarding Flow
1. Go to `/onboarding/goals`
2. Select or create goals
3. Go to `/onboarding/categories`
4. Select categories
5. Complete setup

### 3. Time Tracking
1. Go to `/track`
2. Fill in the form:
   - Activity: "Morning workout"
   - Duration: 30 minutes
   - Category: "Exercise"
   - Mood: "Great"
3. Submit to see it in today's list

### 4. Daily Reflection
1. Go to `/reflection/2026-02-15` (or today's date)
2. Fill in:
   - Summary of your day
   - Rating (1-10)
   - Highlights
   - Improvements
   - Gratitude
3. Submit

### 5. Dashboard
1. Go to `/dashboard`
2. View:
   - Today's total time
   - Weekly average
   - Last 7 days chart
   - Category breakdown pie chart

### 6. Calendar
1. Go to `/calendar`
2. Click any day to add a reflection for that date
3. See time totals for each day

### 7. AI Features

**Generate Weekly Report:**
```bash
curl -X POST http://localhost:3000/api/ai/report \
  -H "Content-Type: application/json" \
  -H "Cookie: YOUR_SESSION_COOKIE"
```

**Chat with AI:**
```bash
curl -X POST http://localhost:3000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Cookie: YOUR_SESSION_COOKIE" \
  -d '{"message": "How many hours did I track this week?"}'
```

## 📝 API Testing Examples

### Time Entries

**Create Entry:**
```bash
curl -X POST http://localhost:3000/api/time-entries \
  -H "Content-Type: application/json" \
  -d '{
    "activity_title": "Code review",
    "duration_minutes": 45,
    "start_time": "2026-02-15T10:00:00Z",
    "end_time": "2026-02-15T10:45:00Z",
    "category": "Work",
    "mood": "Good"
  }'
```

**Get Entries:**
```bash
curl http://localhost:3000/api/time-entries
```

### Goals

**Create Goal:**
```bash
curl -X POST http://localhost:3000/api/goals \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Practice guitar",
    "target_type": "weekly",
    "target_value": 5,
    "priority": 4
  }'
```

### Reflections

**Create Reflection:**
```bash
curl -X POST http://localhost:3000/api/reflections \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2026-02-15",
    "day_summary": "Great productive day",
    "rating_1_10": 8,
    "highlights": "Completed project milestone",
    "improvements": "Take more breaks",
    "gratitude": "Supportive team"
  }'
```

## 🚀 Deployment Checklist

### For Replit:
- [x] Add environment variables to Replit Secrets
- [x] Click "Run" - automatic build and deploy
- [x] Access at your Replit URL

### For Vercel/Netlify:
- [x] Connect your GitHub repo
- [x] Add environment variables in dashboard
- [x] Deploy

### Environment Variables Required:
```
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## ✅ Final Verification

- ✅ All 8 pages compile and render
- ✅ All 14 API routes return JSON
- ✅ Database tables created with RLS
- ✅ Email OTP authentication works
- ✅ Time tracking stores and displays entries
- ✅ Dashboard shows charts with Recharts
- ✅ AI endpoints generate reports and chat responses
- ✅ Build succeeds: `npm run build`
- ✅ TypeScript types are strict and working
- ✅ README and setup documentation complete

## 🎉 You're Ready!

Your Roozi app is fully functional and ready for use. Start tracking your time, reflecting on your days, and achieving your goals!
