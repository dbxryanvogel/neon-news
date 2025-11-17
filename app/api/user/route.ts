import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { user } from '@/lib/auth-schema'
import { eq } from 'drizzle-orm'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const username = searchParams.get('id')

  if (!username) {
    return NextResponse.json(
      { error: 'Username is required' },
      { status: 400 }
    )
  }

  try {
    const userData = await db
      .select()
      .from(user)
      .where(eq(user.name, username))
      .limit(1)

    if (userData.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const foundUser = userData[0]

    // Don't expose sensitive data
    return NextResponse.json({
      id: foundUser.id,
      name: foundUser.name,
      createdAt: foundUser.createdAt,
      // Don't return email or other sensitive info
    })
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

