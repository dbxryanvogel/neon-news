import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { comments, posts, votes } from '@/lib/schema'
import { user as authUser } from '@/lib/auth-schema'
import { eq, and, sql } from 'drizzle-orm'
import { getAuthUser, createErrorResponse } from '@/lib/utils/api'
import { Comment } from '@/lib/types/api'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const { id } = await params
    const body = await request.json()
    const { text } = body

    // Check if comment exists and user owns it
    const [existingComment] = await db
      .select()
      .from(comments)
      .where(eq(comments.id, id))
      .limit(1)

    if (!existingComment) {
      return createErrorResponse('Comment not found', 404)
    }

    if (existingComment.authorId !== user.id) {
      return createErrorResponse('Forbidden', 403)
    }

    // Validation
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return createErrorResponse('Text cannot be empty', 400)
    }

    // Update comment
    await db
      .update(comments)
      .set({ text: text.trim() })
      .where(eq(comments.id, id))

    // Fetch updated comment with author
    const [updatedComment] = await db
      .select({
        id: comments.id,
        postId: comments.postId,
        parentId: comments.parentId,
        authorId: comments.authorId,
        authorName: authUser.name,
        text: comments.text,
        points: comments.points,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
      })
      .from(comments)
      .leftJoin(authUser, eq(comments.authorId, authUser.id))
      .where(eq(comments.id, id))

    const response: Comment = {
      id: updatedComment.id,
      postId: updatedComment.postId,
      parentId: updatedComment.parentId,
      authorId: updatedComment.authorId,
      authorName: updatedComment.authorName || 'Unknown',
      text: updatedComment.text,
      points: updatedComment.points,
      createdAt: updatedComment.createdAt,
      updatedAt: updatedComment.updatedAt,
      userVoted: false,
    }

    return Response.json(response)
  } catch (error) {
    console.error('Error updating comment:', error)
    return createErrorResponse('Failed to update comment', 500)
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const { id } = await params

    // Check if comment exists and user owns it
    const [existingComment] = await db
      .select()
      .from(comments)
      .where(eq(comments.id, id))
      .limit(1)

    if (!existingComment) {
      return createErrorResponse('Comment not found', 404)
    }

    if (existingComment.authorId !== user.id) {
      return createErrorResponse('Forbidden', 403)
    }

    // Soft delete and decrement post comment count (neon-http doesn't support transactions)
    await db.update(comments).set({ deleted: true }).where(eq(comments.id, id))

    await db
      .update(posts)
      .set({ commentCount: sql`${posts.commentCount} - 1` })
      .where(eq(posts.id, existingComment.postId))

    return Response.json({ success: true })
  } catch (error) {
    console.error('Error deleting comment:', error)
    return createErrorResponse('Failed to delete comment', 500)
  }
}

