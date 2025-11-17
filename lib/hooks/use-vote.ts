import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createVote } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { CreateVoteInput, Post, Comment } from '@/lib/types/api'

export function useVote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateVoteInput) => createVote(data),
    onMutate: async (variables) => {
      const { postId, commentId } = variables

      if (postId) {
        // Cancel outgoing refetches
        await queryClient.cancelQueries({ queryKey: queryKeys.posts.detail(postId) })
        await queryClient.cancelQueries({ queryKey: queryKeys.posts.lists() })

        // Snapshot previous values
        const previousPost = queryClient.getQueryData<Post>(queryKeys.posts.detail(postId))
        const previousPosts = queryClient.getQueriesData({ queryKey: queryKeys.posts.lists() })

        // Optimistically update post
        queryClient.setQueryData<Post>(queryKeys.posts.detail(postId), (old) => {
          if (!old) return old
          return {
            ...old,
            points: old.points + 1,
            userVoted: true,
          }
        })

        // Optimistically update posts lists
        previousPosts.forEach(([queryKey, data]) => {
          if (data && Array.isArray(data.pages)) {
            queryClient.setQueryData(queryKey, {
              ...data,
              pages: data.pages.map((page: any) => ({
                ...page,
                data: page.data.map((post: Post) =>
                  post.id === postId
                    ? { ...post, points: post.points + 1, userVoted: true }
                    : post
                ),
              })),
            })
          }
        })

        return { previousPost, previousPosts }
      }

      if (commentId) {
        // For comments, we need to find the postId first
        // This is a simplified version - in production you might want to pass postId
        await queryClient.cancelQueries({ queryKey: queryKeys.comments.all })
        
        // Update comment in all comment queries
        queryClient.setQueriesData({ queryKey: queryKeys.comments.all }, (old: any) => {
          if (!old || !old.comments) return old
          const updateComment = (comments: Comment[]): Comment[] => {
            return comments.map((comment) => {
              if (comment.id === commentId) {
                return { ...comment, points: comment.points + 1, userVoted: true }
              }
              if (comment.children) {
                return { ...comment, children: updateComment(comment.children) }
              }
              return comment
            })
          }
          return { comments: updateComment(old.comments) }
        })

        return {}
      }

      return {}
    },
    onError: (err, variables, context: any) => {
      // Rollback on error
      if (variables.postId && context?.previousPost) {
        queryClient.setQueryData(queryKeys.posts.detail(variables.postId), context.previousPost)
      }
      if (variables.postId && context?.previousPosts) {
        context.previousPosts.forEach(([queryKey, data]: [any, any]) => {
          queryClient.setQueryData(queryKey, data)
        })
      }
    },
    onSuccess: (data, variables) => {
      // Invalidate to ensure consistency
      if (variables.postId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.posts.detail(variables.postId) })
        queryClient.invalidateQueries({ queryKey: queryKeys.posts.lists() })
      }
      if (variables.commentId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.comments.all })
      }
    },
  })
}

