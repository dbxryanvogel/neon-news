import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createComment } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { CreateCommentInput, Comment } from '@/lib/types/api'
import { generateId } from '@/lib/utils'

export function useCreateComment(postId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateCommentInput) => createComment(postId, data),
    onMutate: async (newComment) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.comments.list(postId) })

      // Snapshot previous value
      const previousComments = queryClient.getQueryData<{ comments: Comment[] }>(
        queryKeys.comments.list(postId)
      )

      // Optimistically update comments
      const tempId = generateId()
      const optimisticComment: Comment = {
        id: tempId,
        postId,
        parentId: newComment.parentId || null,
        authorId: '', // Will be filled by server
        authorName: 'You',
        text: newComment.text,
        points: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        userVoted: false,
      }

      queryClient.setQueryData<{ comments: Comment[] }>(
        queryKeys.comments.list(postId),
        (old) => {
          if (!old) return { comments: [optimisticComment] }
          return {
            comments: [...old.comments, optimisticComment],
          }
        }
      )

      // Optimistically update post comment count
      queryClient.setQueryData(queryKeys.posts.detail(postId), (old: any) => {
        if (!old) return old
        return {
          ...old,
          commentCount: old.commentCount + 1,
        }
      })

      return { previousComments }
    },
    onError: (err, newComment, context) => {
      // Rollback on error
      if (context?.previousComments) {
        queryClient.setQueryData(queryKeys.comments.list(postId), context.previousComments)
      }
    },
    onSuccess: () => {
      // Invalidate to refetch with server data
      queryClient.invalidateQueries({ queryKey: queryKeys.comments.list(postId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.detail(postId) })
    },
  })
}

