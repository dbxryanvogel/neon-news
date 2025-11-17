import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteComment } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'

export function useDeleteComment(id: string, postId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => deleteComment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments.list(postId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.detail(postId) })
    },
  })
}

