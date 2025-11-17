import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user } from '@/lib/auth-schema'
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'

export interface Cursor {
  createdAt: string
  id: string
}

/**
 * Get authenticated user from Better Auth session or override header
 * Returns null if not authenticated
 */
export async function getAuthUser(request: Request) {
  try {
    // Check for override header (for seeding scripts)
    const overrideHeader = request.headers.get('x-override-header')
    const overrideSecret = process.env.OVERRIDE_HEADER_SECRET
    
    if (overrideHeader && overrideSecret && overrideHeader === overrideSecret) {
      // Get or create seed user
      const seedEmail = process.env.SEED_USER_EMAIL || 'seed@example.com'
      const seedName = process.env.SEED_USER_NAME || 'Seed User'
      
      let seedUser = await db
        .select()
        .from(user)
        .where(eq(user.email, seedEmail))
        .limit(1)
        .then(rows => rows[0] || null)
      
      if (!seedUser) {
        // Create seed user if it doesn't exist
        const userId = nanoid()
        const [newUser] = await db
          .insert(user)
          .values({
            id: userId,
            email: seedEmail,
            name: seedName,
            emailVerified: true,
          })
          .returning()
        
        seedUser = newUser
      }
      
      return seedUser
    }
    
    // Normal Better Auth session check
    const headers: Record<string, string> = {}
    request.headers.forEach((value, key) => {
      headers[key] = value
    })
    
    const session = await auth.api.getSession({ headers })
    return session?.user || null
  } catch (error) {
    return null
  }
}

/**
 * Require authentication - throws 401 if not authenticated
 */
export async function requireAuth(request: Request) {
  const user = await getAuthUser(request)
  if (!user) {
    throw new Error('UNAUTHORIZED')
  }
  return user
}

/**
 * Create standardized error response
 */
export function createErrorResponse(message: string, status: number = 400) {
  return Response.json({ error: message }, { status })
}

/**
 * Parse cursor string to cursor object
 */
export function parseCursor(cursor: string | null): Cursor | null {
  if (!cursor) return null
  try {
    const decoded = Buffer.from(cursor, 'base64').toString('utf-8')
    return JSON.parse(decoded) as Cursor
  } catch {
    return null
  }
}

/**
 * Build cursor string from date and id
 */
export function buildCursor(createdAt: Date, id: string): string {
  const cursor: Cursor = {
    createdAt: createdAt.toISOString(),
    id,
  }
  return Buffer.from(JSON.stringify(cursor)).toString('base64')
}

/**
 * Calculate Hacker News ranking score
 * Formula: (points - 1) / (age_in_hours + 2)^1.8
 */
export function calculateHNRank(points: number, createdAt: Date): number {
  const ageInHours = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60)
  return (points - 1) / Math.pow(ageInHours + 2, 1.8)
}

/**
 * Generate a unique ID using nanoid
 * @deprecated Use generateId from '@/lib/utils' instead for client-side code
 */
export function generateId(): string {
  return nanoid()
}

