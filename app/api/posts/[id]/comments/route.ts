import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { comments, posts, votes } from '@/lib/schema'
import { user as authUser } from '@/lib/auth-schema'
import { eq, and, sql, inArray } from 'drizzle-orm'
import { getAuthUser, createErrorResponse, generateId } from '@/lib/utils/api'
import { Comment, CreateCommentInput } from '@/lib/types/api'

// Helper to build comment tree
function buildCommentTree(
  flatComments: Array<Comment & { parentId: string | null }>,
  parentId: string | null = null
): Comment[] {
  return flatComments
    .filter((comment) => comment.parentId === parentId)
    .map((comment) => ({
      ...comment,
      children: buildCommentTree(flatComments, comment.id),
    }))
    .sort((a, b) => b.points - a.points) // Sort by points descending
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await params
    const currentUser = await getAuthUser(request)

    // Verify post exists
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.deleted, false)))
      .limit(1)

    if (!post) {
      return createErrorResponse('Post not found', 404)
    }

    // Fetch all comments for this post
    const allComments = await db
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
        deleted: comments.deleted,
        dead: comments.dead,
      })
      .from(comments)
      .leftJoin(authUser, eq(comments.authorId, authUser.id))
      .where(
        and(
          eq(comments.postId, postId),
          eq(comments.deleted, false),
          eq(comments.dead, false)
        )
      )

    // Get user votes if authenticated
    let userVotes: Set<string> = new Set()
    if (currentUser && allComments.length > 0) {
      const commentIds = allComments.map((c) => c.id)
      const userVoteRecords = await db
        .select({ commentId: votes.commentId })
        .from(votes)
        .where(
          and(
            eq(votes.userId, currentUser.id),
            sql`${votes.commentId} IS NOT NULL`,
            inArray(votes.commentId, commentIds)
          )
        )

      userVotes = new Set(
        userVoteRecords
          .map((v) => v.commentId)
          .filter((id): id is string => id !== null)
      )
    }

    // Format comments
    const formattedComments: Array<Comment & { parentId: string | null }> =
      allComments.map((comment) => ({
        id: comment.id,
        postId: comment.postId,
        parentId: comment.parentId,
        authorId: comment.authorId,
        authorName: comment.authorName || 'Unknown',
        text: comment.text,
        points: comment.points,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
        userVoted: userVotes.has(comment.id),
      }))

    // Build tree structure
    const commentTree = buildCommentTree(formattedComments)

    return Response.json({ comments: commentTree })
  } catch (error) {
    console.error('Error fetching comments:', error)
    return createErrorResponse('Failed to fetch comments', 500)
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const { id: postId } = await params
    const body: CreateCommentInput = await request.json()
    const { text, parentId } = body

    // Validation
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return createErrorResponse('Text is required', 400)
    }

    // Verify post exists
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.deleted, false)))
      .limit(1)

    if (!post) {
      return createErrorResponse('Post not found', 404)
    }

    // If parentId provided, verify parent comment exists
    if (parentId) {
      const [parentComment] = await db
        .select()
        .from(comments)
        .where(
          and(
            eq(comments.id, parentId),
            eq(comments.postId, postId),
            eq(comments.deleted, false)
          )
        )
        .limit(1)

      if (!parentComment) {
        return createErrorResponse('Parent comment not found', 404)
      }
    }

    const id = generateId()

    // Insert comment and update post comment count (neon-http doesn't support transactions)
    await db.insert(comments).values({
      id,
      postId,
      parentId: parentId || null,
      authorId: user.id,
      text: text.trim(),
      points: 0,
      deleted: false,
      dead: false,
    })

    await db
      .update(posts)
      .set({ commentCount: sql`${posts.commentCount} + 1` })
      .where(eq(posts.id, postId))

    // Fetch created comment with author
    const [newComment] = await db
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
      id: newComment.id,
      postId: newComment.postId,
      parentId: newComment.parentId,
      authorId: newComment.authorId,
      authorName: newComment.authorName || 'Unknown',
      text: newComment.text,
      points: newComment.points,
      createdAt: newComment.createdAt,
      updatedAt: newComment.updatedAt,
      userVoted: false,
    }

    return Response.json(response, { status: 201 })
  } catch (error) {
    console.error('Error creating comment:', error)
    return createErrorResponse('Failed to create comment', 500)
  }
}

