import { db } from '@/lib/db'
import { posts } from '@/lib/schema'
import { user as authUser } from '@/lib/auth-schema'
import { eq, and, or, lt, desc, sql } from 'drizzle-orm'
import { parseCursor, buildCursor, calculateHNRank } from '@/lib/utils/api'
import { PaginatedResponse, Post } from '@/lib/types/api'

export async function fetchPostsServer(filters: {
  type?: 'story' | 'ask' | 'show' | 'job' | null
  cursor?: string | null
  limit?: number
} = {}): Promise<PaginatedResponse<Post>> {
  const { type, cursor, limit = 30 } = filters
  
  // Note: User votes will be fetched client-side for better performance
  // Server-side we just fetch posts without vote status
  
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

  // Format response (userVoted will be set client-side)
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
    userVoted: false, // Will be updated client-side
  }))

  // Build next cursor
  const nextCursor = hasNextPage && postsToReturn.length > 0
    ? buildCursor(
        postsToReturn[postsToReturn.length - 1].createdAt,
        postsToReturn[postsToReturn.length - 1].id
      )
    : null

  return {
    data: formattedPosts,
    nextCursor,
  }
}

