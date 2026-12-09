
import 'dotenv/config'
import app from './app'

const PORT = Number(process.env.PORT || 5000)

app.listen(PORT, '127.0.0.1', () => {
  console.log('======================================')
  console.log('       GoalFlow Backend Server')
  console.log('======================================')
  console.log(`Server: http://localhost:${PORT}`)
  console.log(`Health: http://localhost:${PORT}/api/health`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
  console.log('Status: Running successfully')
  console.log('======================================')
})
