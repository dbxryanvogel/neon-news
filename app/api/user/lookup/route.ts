import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { user } from '@/lib/auth-schema'
import { eq, or } from 'drizzle-orm'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const identifier = searchParams.get('identifier') // Can be username or email

  if (!identifier) {
    return NextResponse.json(
      { error: 'Identifier is required' },
      { status: 400 }
    )
  }

  try {
    const userData = await db
      .select({
        email: user.email,
        name: user.name,
      })
      .from(user)
      .where(
        or(
          eq(user.name, identifier),
          eq(user.email, identifier)
        )
      )
      .limit(1)

    if (userData.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      email: userData[0].email,
      name: userData[0].name,
    })
  } catch (error) {
    console.error('Error looking up user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

