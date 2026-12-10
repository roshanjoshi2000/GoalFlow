
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import authRoutes from './routes/authRoutes'
import goalRoutes from './routes/goalRoutes'
import packageRoutes from './routes/packageRoutes'
import activityRoutes from './routes/activityRoutes'
import reminderRoutes from './routes/reminderRoutes'

const app = express()

if (process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1)
}

// Security middleware
app.use(helmet())

// Allow requests from the GoalFlow frontend
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  })
)

// Parse incoming JSON requests
app.use(express.json({ limit: '100kb' }))

// Limit excessive API requests
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: process.env.NODE_ENV === 'development' ? 5000 : 300,
    skip: (req) => req.path === '/health',
    message: {
      success: false,
      message: 'Too many requests. Please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  })
)

// API welcome endpoint
app.get('/', (_req, res) => {
  res.json({
    application: 'GoalFlow',
    message: 'Welcome to the GoalFlow API',
    version: '1.0.0',
    inspiration: "ISKCON's Sadhana Chart",
  })
})

// Server health check
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'GoalFlow API',
    timestamp: new Date().toISOString(),
  })
})

// Authentication endpoints
app.use('/api/auth', authRoutes)

// Personalised goal endpoints
app.use('/api/goals', goalRoutes)

// Standard goal package endpoints
app.use('/api/packages', packageRoutes)

// Activity tracking endpoints
app.use('/api/activities', activityRoutes)

// Reminder management endpoints
app.use('/api/reminders', reminderRoutes)

// Handle unknown endpoints
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
  })
})

export default app







