import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { votes, posts, comments } from '@/lib/schema'
import { eq, and, sql } from 'drizzle-orm'
import { getAuthUser, createErrorResponse, generateId } from '@/lib/utils/api'
import { CreateVoteInput } from '@/lib/types/api'

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const body: CreateVoteInput = await request.json()
    const { postId, commentId } = body

    // Validation: exactly one must be provided
    if ((!postId && !commentId) || (postId && commentId)) {
      return createErrorResponse('Either postId or commentId must be provided, but not both', 400)
    }

    // Check if user is trying to vote on their own content
    if (postId) {
      const [post] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1)
      if (!post) {
        return createErrorResponse('Post not found', 404)
      }
      if (post.authorId === user.id) {
        return createErrorResponse('Cannot vote on your own post', 400)
      }
    }

    if (commentId) {
      const [comment] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1)
      if (!comment) {
        return createErrorResponse('Comment not found', 404)
      }
      if (comment.authorId === user.id) {
        return createErrorResponse('Cannot vote on your own comment', 400)
      }
    }

    // Check if vote already exists
    const existingVote = postId
      ? await db
          .select()
          .from(votes)
          .where(and(eq(votes.userId, user.id), eq(votes.postId, postId)))
          .limit(1)
      : await db
          .select()
          .from(votes)
          .where(and(eq(votes.userId, user.id), eq(votes.commentId, commentId!)))
          .limit(1)

    if (existingVote.length > 0) {
      return createErrorResponse('Vote already exists', 400)
    }

    const id = generateId()

    // Create vote and update points (neon-http doesn't support transactions)
    await db.insert(votes).values({
      id,
      userId: user.id,
      postId: postId || null,
      commentId: commentId || null,
    })

    if (postId) {
      await db
        .update(posts)
        .set({ points: sql`${posts.points} + 1` })
        .where(eq(posts.id, postId))
    } else if (commentId) {
      await db
        .update(comments)
        .set({ points: sql`${comments.points} + 1` })
        .where(eq(comments.id, commentId))
    }

    return Response.json({ success: true }, { status: 201 })
  } catch (error: any) {
    // Handle unique constraint violation
    if (error?.code === '23505' || error?.message?.includes('unique')) {
      return createErrorResponse('Vote already exists', 400)
    }
    console.error('Error creating vote:', error)
    return createErrorResponse('Failed to create vote', 500)
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const searchParams = request.nextUrl.searchParams
    const postId = searchParams.get('postId')
    const commentId = searchParams.get('commentId')

    // Validation: exactly one must be provided
    if ((!postId && !commentId) || (postId && commentId)) {
      return createErrorResponse('Either postId or commentId must be provided, but not both', 400)
    }

    // Find and delete vote
    let deletedVote
    if (postId) {
      deletedVote = await db
        .delete(votes)
        .where(and(eq(votes.userId, user.id), eq(votes.postId, postId)))
        .returning()
        .then((result) => result[0])
    } else {
      deletedVote = await db
        .delete(votes)
        .where(and(eq(votes.userId, user.id), eq(votes.commentId, commentId!)))
        .returning()
        .then((result) => result[0])
    }

    if (!deletedVote) {
      return createErrorResponse('Vote not found', 404)
    }

    // Decrement points (neon-http doesn't support transactions)
    if (postId) {
      await db
        .update(posts)
        .set({ points: sql`${posts.points} - 1` })
        .where(eq(posts.id, postId))
    } else if (commentId) {
      await db
        .update(comments)
        .set({ points: sql`${comments.points} - 1` })
        .where(eq(comments.id, commentId))
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error('Error deleting vote:', error)
    return createErrorResponse('Failed to delete vote', 500)
  }
}

