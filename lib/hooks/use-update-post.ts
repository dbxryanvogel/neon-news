import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updatePost } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { CreatePostInput } from '@/lib/types/api'

export function useUpdatePost(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<CreatePostInput>) => updatePost(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.detail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.lists() })
    },
  })
}

