export interface PostFilters {
  type?: 'story' | 'ask' | 'show' | 'job' | null
  cursor?: string | null
  limit?: number
}

export const queryKeys = {
  posts: {
    all: ['posts'] as const,
    lists: () => [...queryKeys.posts.all, 'list'] as const,
    list: (filters: PostFilters) => [...queryKeys.posts.lists(), filters] as const,
    details: () => [...queryKeys.posts.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.posts.details(), id] as const,
  },
  comments: {
    all: ['comments'] as const,
    lists: () => [...queryKeys.comments.all, 'list'] as const,
    list: (postId: string) => [...queryKeys.comments.lists(), postId] as const,
  },
  votes: {
    all: ['votes'] as const,
    post: (postId: string) => [...queryKeys.votes.all, 'post', postId] as const,
    comment: (commentId: string) => [...queryKeys.votes.all, 'comment', commentId] as const,
  },
}

