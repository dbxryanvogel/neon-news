import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as authSchema from './auth-schema'
import * as appSchema from './schema'

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL is not set')
  }
  return url
}

// Lazy initialization - only access env var when db is actually used
const sql = neon(getDatabaseUrl())

export const db = drizzle(sql, { schema: { ...authSchema, ...appSchema } })