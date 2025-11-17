import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { posts, votes } from '@/lib/schema'
import { user as authUser } from '@/lib/auth-schema'
import { eq, and, or, lt, desc, sql, inArray } from 'drizzle-orm'
import { getAuthUser, parseCursor, buildCursor, calculateHNRank, createErrorResponse, generateId } from '@/lib/utils/api'
import { PaginatedResponse, Post } from '@/lib/types/api'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const type = searchParams.get('type') as 'story' | 'ask' | 'show' | 'job' | null
    const cursor = searchParams.get('cursor')
    const limit = parseInt(searchParams.get('limit') || '30', 10)

    const currentUser = await getAuthUser(request)
    const parsedCursor = parseCursor(cursor)

    // Build where conditions
    const conditions = [
      eq(posts.deleted, false),
      eq(posts.dead, false),
      type ? eq(posts.type, type) : undefined,
    ].filter(Boolean)

    // Add cursor pagination condition
    if (parsedCursor) {
      conditions.push(
        or(
          lt(posts.createdAt, new Date(parsedCursor.createdAt)),
          sql`${posts.createdAt} = ${new Date(parsedCursor.createdAt)} AND ${posts.id} < ${parsedCursor.id}`
        )!
      )
    }

    // Fetch posts
    const allPosts = await db
      .select({
        id: posts.id,
        type: posts.type,
        title: posts.title,
        url: posts.url,
        text: posts.text,
        authorId: posts.authorId,
        authorName: authUser.name,
        points: posts.points,
        commentCount: posts.commentCount,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
      })
      .from(posts)
      .leftJoin(authUser, eq(posts.authorId, authUser.id))
      .where(and(...conditions))
      .orderBy(desc(posts.createdAt), desc(posts.id))
      .limit(limit + 1) // Fetch one extra to check if there's a next page

    // Calculate HN rank and sort
    const postsWithRank = allPosts.map((post) => ({
      ...post,
      rank: calculateHNRank(post.points, post.createdAt),
    }))
    postsWithRank.sort((a, b) => b.rank - a.rank)

    // Check if there's a next page
    const hasNextPage = postsWithRank.length > limit
    const postsToReturn = hasNextPage ? postsWithRank.slice(0, limit) : postsWithRank

    // Get user votes if authenticated
    let userVotes: Set<string> = new Set()
    if (currentUser && postsToReturn.length > 0) {
      const userVoteRecords = await db
        .select({ postId: votes.postId })
        .from(votes)
        .where(
          and(
            eq(votes.userId, currentUser.id),
            inArray(
              votes.postId,
              postsToReturn.map((p) => p.id).filter((id): id is string => id !== null)
            )
          )
        )

      userVotes = new Set(
        userVoteRecords.map((v) => v.postId).filter((id): id is string => id !== null)
      )
    }

    // Format response
    const formattedPosts: Post[] = postsToReturn.map((post) => ({
      id: post.id,
      type: post.type as 'story' | 'ask' | 'show' | 'job',
      title: post.title,
      url: post.url,
      text: post.text,
      authorId: post.authorId,
      authorName: post.authorName || 'Unknown',
      points: post.points,
      commentCount: post.commentCount,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      userVoted: userVotes.has(post.id),
    }))

    // Build next cursor
    const nextCursor = hasNextPage && postsToReturn.length > 0
      ? buildCursor(
          postsToReturn[postsToReturn.length - 1].createdAt,
          postsToReturn[postsToReturn.length - 1].id
        )
      : null

    const response: PaginatedResponse<Post> = {
      data: formattedPosts,
      nextCursor,
    }

    return Response.json(response)
  } catch (error) {
    console.error('Error fetching posts:', error)
    return createErrorResponse('Failed to fetch posts', 500)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { type, title, url, text } = body

    // Validation
    if (!type || !['story', 'ask', 'show', 'job'].includes(type)) {
      return createErrorResponse('Invalid post type', 400)
    }
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return createErrorResponse('Title is required', 400)
    }
    if (type === 'story' && !url) {
      return createErrorResponse('URL is required for story posts', 400)
    }
    if ((type === 'ask' || type === 'show') && !text) {
      return createErrorResponse('Text is required for ask/show posts', 400)
    }

    // Generate ID
    const id = generateId()

    // Insert post
    const [newPost] = await db
      .insert(posts)
      .values({
        id,
        type,
        title: title.trim(),
        url: url?.trim() || null,
        text: text?.trim() || null,
        authorId: user.id,
        points: 0,
        commentCount: 0,
        deleted: false,
        dead: false,
        flagged: false,
      })
      .returning()

    // Fetch with author name
    const [postWithAuthor] = await db
      .select({
        id: posts.id,
        type: posts.type,
        title: posts.title,
        url: posts.url,
        text: posts.text,
        authorId: posts.authorId,
        authorName: authUser.name,
        points: posts.points,
        commentCount: posts.commentCount,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
      })
      .from(posts)
      .leftJoin(authUser, eq(posts.authorId, authUser.id))
      .where(eq(posts.id, id))

    const response: Post = {
      id: postWithAuthor.id,
      type: postWithAuthor.type as 'story' | 'ask' | 'show' | 'job',
      title: postWithAuthor.title,
      url: postWithAuthor.url,
      text: postWithAuthor.text,
      authorId: postWithAuthor.authorId,
      authorName: postWithAuthor.authorName || 'Unknown',
      points: postWithAuthor.points,
      commentCount: postWithAuthor.commentCount,
      createdAt: postWithAuthor.createdAt,
      updatedAt: postWithAuthor.updatedAt,
      userVoted: false,
    }

    return Response.json(response, { status: 201 })
  } catch (error) {
    console.error('Error creating post:', error)
    return createErrorResponse('Failed to create post', 500)
  }
}

