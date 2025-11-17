import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateComment } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'

export function useUpdateComment(id: string, postId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { text: string }) => updateComment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments.list(postId) })
    },
  })
}

