export interface Post {
  id: string
  type: 'story' | 'ask' | 'show' | 'job'
  title: string
  url: string | null
  text: string | null
  authorId: string
  authorName: string
  points: number
  commentCount: number
  createdAt: Date
  updatedAt: Date
  userVoted?: boolean
}

export interface Comment {
  id: string
  postId: string
  parentId: string | null
  authorId: string
  authorName: string
  text: string
  points: number
  createdAt: Date
  updatedAt: Date
  children?: Comment[]
  userVoted?: boolean
}

export interface CreatePostInput {
  type: 'story' | 'ask' | 'show' | 'job'
  title: string
  url?: string
  text?: string
}

export interface CreateCommentInput {
  postId: string
  parentId?: string
  text: string
}

export interface CreateVoteInput {
  postId?: string
  commentId?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  nextCursor: string | null
}

