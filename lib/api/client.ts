import { Post, Comment, CreatePostInput, CreateCommentInput, CreateVoteInput, PaginatedResponse } from '@/lib/types/api'
import { PostFilters } from './query-keys'

async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(endpoint, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(error.error || `HTTP error! status: ${response.status}`)
  }

  return response.json()
}

// Posts API
export async function fetchPosts(filters: PostFilters = {}): Promise<PaginatedResponse<Post>> {
  const params = new URLSearchParams()
  if (filters.type) params.set('type', filters.type)
  if (filters.cursor) params.set('cursor', filters.cursor)
  if (filters.limit) params.set('limit', filters.limit.toString())

  return apiRequest<PaginatedResponse<Post>>(`/api/posts?${params.toString()}`)
}

export async function fetchPost(id: string): Promise<Post> {
  return apiRequest<Post>(`/api/posts/${id}`)
}

export async function createPost(data: CreatePostInput): Promise<Post> {
  return apiRequest<Post>('/api/posts', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updatePost(id: string, data: Partial<CreatePostInput>): Promise<Post> {
  return apiRequest<Post>(`/api/posts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deletePost(id: string): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>(`/api/posts/${id}`, {
    method: 'DELETE',
  })
}

// Comments API
export async function fetchComments(postId: string): Promise<{ comments: Comment[] }> {
  return apiRequest<{ comments: Comment[] }>(`/api/posts/${postId}/comments`)
}

export async function createComment(postId: string, data: CreateCommentInput): Promise<Comment> {
  return apiRequest<Comment>(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateComment(id: string, data: { text: string }): Promise<Comment> {
  return apiRequest<Comment>(`/api/comments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteComment(id: string): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>(`/api/comments/${id}`, {
    method: 'DELETE',
  })
}

// Votes API
export async function createVote(data: CreateVoteInput): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>('/api/votes', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function deleteVote(params: { postId?: string; commentId?: string }): Promise<{ success: boolean }> {
  const searchParams = new URLSearchParams()
  if (params.postId) searchParams.set('postId', params.postId)
  if (params.commentId) searchParams.set('commentId', params.commentId)

  return apiRequest<{ success: boolean }>(`/api/votes?${searchParams.toString()}`, {
    method: 'DELETE',
  })
}

