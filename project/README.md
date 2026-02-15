# Roozi - Time Tracking & Reflection App

A full-stack time tracking and daily reflection app built with Next.js, Supabase, and Recharts.

## Features

- **Email OTP Authentication** - Secure login via Supabase Auth
- **Onboarding Flow** - Set goals and choose categories
- **Time Tracking** - Log activities with duration, category, mood, and notes
- **Daily Reflections** - Document your thoughts and rate your day
- **Dashboard** - Visualize your time tracking data with charts
- **Calendar View** - See daily totals at a glance
- **AI Insights** - Generate weekly reports and chat about your data
- **CRUD API Routes** - Full REST API for all resources

## Tech Stack

- **Frontend**: Next.js 13 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth (Email OTP)
- **Charts**: Recharts
- **Deployment**: Replit-ready

## Setup Instructions

### 1. Supabase Setup

1. Create a Supabase account at [supabase.com](https://supabase.com)
2. Create a new project
3. Once the project is ready, go to **Settings** → **API**
4. Copy the following values:
   - Project URL
   - anon (public) key
   - service_role key (keep this secret!)

### 2. Environment Variables

Create a `.env` file in the root directory (or use Replit Secrets) with:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 3. Database Setup

The database migration has already been applied if you're using the connected Supabase instance. If you need to set up a new database, the migration file creates:

- `goals` - User goals with targets
- `time_entries` - Time tracking entries
- `daily_reflections` - Daily reflection entries
- `ai_reports` - Generated AI reports
- `user_settings` - User preferences and onboarding status

All tables have Row Level Security (RLS) enabled so users can only access their own data.

### 4. Install Dependencies

```bash
npm install
```

### 5. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` to see the app.

### 6. Build for Production

```bash
npm run build
npm run start
```

## Replit Deployment

This app is ready to deploy on Replit:

1. Import this repository to Replit
2. Add your Supabase credentials to **Secrets** (environment variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Click **Run** - Replit will automatically:
   - Install dependencies
   - Build the app
   - Start the server

The app will be available at your Replit URL.

## Project Structure

```
├── app/
│   ├── api/              # API routes (CRUD + AI)
│   ├── dashboard/        # Dashboard with charts
│   ├── track/            # Time tracking page
│   ├── calendar/         # Calendar view
│   ├── reflection/[date]/# Daily reflection form
│   ├── onboarding/       # Goals and categories setup
│   └── login/            # Email OTP login
├── components/
│   ├── ui/               # shadcn/ui components
│   └── navigation.tsx    # Main navigation
├── lib/
│   ├── supabase/         # Supabase client utilities
│   ├── types/            # TypeScript types
│   └── auth/             # Auth helpers
└── README.md
```

## API Routes

### Time Entries
- `GET /api/time-entries` - List entries (filter by date)
- `POST /api/time-entries` - Create entry
- `PUT /api/time-entries` - Update entry
- `DELETE /api/time-entries?id=<id>` - Delete entry

### Goals
- `GET /api/goals` - List goals
- `POST /api/goals` - Create goal
- `PUT /api/goals` - Update goal
- `DELETE /api/goals?id=<id>` - Delete goal

### Reflections
- `GET /api/reflections` - List reflections (filter by date)
- `POST /api/reflections` - Create reflection
- `PUT /api/reflections` - Update reflection
- `DELETE /api/reflections?id=<id>` - Delete reflection

### AI Features
- `POST /api/ai/report` - Generate weekly report
- `POST /api/ai/chat` - Chat with AI about your data

## Usage

1. **Sign Up/Login** - Enter your email and verify with OTP code
2. **Onboarding** - Set your goals and choose categories
3. **Track Time** - Log activities as you complete them
4. **Add Reflections** - Document your day and rate your satisfaction
5. **View Dashboard** - See charts and insights about your time
6. **Generate Reports** - Get AI-powered weekly summaries

## Security

- All database tables use Row Level Security (RLS)
- Users can only access their own data
- Email OTP authentication via Supabase
- Service role key used only in server-side API routes

## License

MIT
