import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteVote } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { Post, Comment } from '@/lib/types/api'

export function useDeleteVote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (params: { postId?: string; commentId?: string }) => deleteVote(params),
    onMutate: async (variables) => {
      const { postId, commentId } = variables

      if (postId) {
        await queryClient.cancelQueries({ queryKey: queryKeys.posts.detail(postId) })
        await queryClient.cancelQueries({ queryKey: queryKeys.posts.lists() })

        const previousPost = queryClient.getQueryData<Post>(queryKeys.posts.detail(postId))
        const previousPosts = queryClient.getQueriesData({ queryKey: queryKeys.posts.lists() })

        // Optimistically update post
        queryClient.setQueryData<Post>(queryKeys.posts.detail(postId), (old) => {
          if (!old) return old
          return {
            ...old,
            points: Math.max(0, old.points - 1),
            userVoted: false,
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
                    ? { ...post, points: Math.max(0, post.points - 1), userVoted: false }
                    : post
                ),
              })),
            })
          }
        })

        return { previousPost, previousPosts }
      }

      if (commentId) {
        await queryClient.cancelQueries({ queryKey: queryKeys.comments.all })
        
        queryClient.setQueriesData({ queryKey: queryKeys.comments.all }, (old: any) => {
          if (!old || !old.comments) return old
          const updateComment = (comments: Comment[]): Comment[] => {
            return comments.map((comment) => {
              if (comment.id === commentId) {
                return { ...comment, points: Math.max(0, comment.points - 1), userVoted: false }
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

