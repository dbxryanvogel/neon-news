import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { posts, votes } from '@/lib/schema'
import { user as authUser } from '@/lib/auth-schema'
import { eq, and } from 'drizzle-orm'
import { getAuthUser, createErrorResponse } from '@/lib/utils/api'
import { Post, CreatePostInput } from '@/lib/types/api'
import { generateId } from '@/lib/utils/api'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const currentUser = await getAuthUser(request)

    // Fetch post with author
    const [post] = await db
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
        deleted: posts.deleted,
        dead: posts.dead,
      })
      .from(posts)
      .leftJoin(authUser, eq(posts.authorId, authUser.id))
      .where(eq(posts.id, id))

    if (!post || post.deleted || post.dead) {
      return createErrorResponse('Post not found', 404)
    }

    // Check if user voted
    let userVoted = false
    if (currentUser) {
      const [vote] = await db
        .select()
        .from(votes)
        .where(and(eq(votes.userId, currentUser.id), eq(votes.postId, id)))
        .limit(1)

      userVoted = !!vote
    }

    const response: Post = {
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
      userVoted,
    }

    return Response.json(response)
  } catch (error) {
    console.error('Error fetching post:', error)
    return createErrorResponse('Failed to fetch post', 500)
  }
}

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
    const { title, url, text } = body

    // Check if post exists and user owns it
    const [existingPost] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, id))
      .limit(1)

    if (!existingPost) {
      return createErrorResponse('Post not found', 404)
    }

    if (existingPost.authorId !== user.id) {
      return createErrorResponse('Forbidden', 403)
    }

    // Build update object
    const updates: Partial<typeof posts.$inferInsert> = {}
    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length === 0) {
        return createErrorResponse('Title cannot be empty', 400)
      }
      updates.title = title.trim()
    }
    if (url !== undefined) {
      updates.url = url ? url.trim() : null
    }
    if (text !== undefined) {
      updates.text = text ? text.trim() : null
    }

    // Update post
    const [updatedPost] = await db
      .update(posts)
      .set(updates)
      .where(eq(posts.id, id))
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

    return Response.json(response)
  } catch (error) {
    console.error('Error updating post:', error)
    return createErrorResponse('Failed to update post', 500)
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

    // Check if post exists and user owns it
    const [existingPost] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, id))
      .limit(1)

    if (!existingPost) {
      return createErrorResponse('Post not found', 404)
    }

    if (existingPost.authorId !== user.id) {
      return createErrorResponse('Forbidden', 403)
    }

    // Soft delete
    await db.update(posts).set({ deleted: true }).where(eq(posts.id, id))

    return Response.json({ success: true })
  } catch (error) {
    console.error('Error deleting post:', error)
    return createErrorResponse('Failed to delete post', 500)
  }
}

