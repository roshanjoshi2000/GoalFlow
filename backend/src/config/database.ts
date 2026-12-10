import 'dotenv/config'
import { Pool } from 'pg'

const connectionString = process.env.DATABASE_URL

const pool = new Pool({
  ...(connectionString
    ? {
        connectionString,
      }
    : {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
      }),

  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
})

pool.on('error', (error) => {
  console.error('Unexpected database pool error:', error.message)
})

export async function testDatabaseConnection(): Promise<void> {
  const result = await pool.query(`
    SELECT
      current_database() AS database,
      current_user AS username,
      NOW() AS connected_at
  `)

  console.log('========================================')
  console.log(' PostgreSQL Connection Successful')
  console.log('========================================')
  console.log('Database:', result.rows[0].database)
  console.log('User:', result.rows[0].username)
  console.log('Connected at:', result.rows[0].connected_at)
  console.log('========================================')
}

export default pool
