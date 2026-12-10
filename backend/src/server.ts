import 'dotenv/config'
import app from './app'
import pool, { testDatabaseConnection } from './config/database'

const PORT = Number(process.env.PORT || 5000)

async function startServer() {
  try {
    await testDatabaseConnection()

    app.listen(PORT, process.env.HOST || '127.0.0.1', () => {
      console.log('========================================')
      console.log('       GoalFlow Backend Server')
      console.log('========================================')
      console.log(`Server: http://localhost:${PORT}`)
      console.log(`Health: http://localhost:${PORT}/api/health`)
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
      console.log('Status: Running successfully')
      console.log('========================================')
    })
  } catch (error) {
    console.error('Failed to start GoalFlow backend:', error)
    await pool.end()
    process.exit(1)
  }
}

startServer()
