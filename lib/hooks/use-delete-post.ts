import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { deletePost } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'

export function useDeletePost(id: string) {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: () => deletePost(id),
    onSuccess: () => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: queryKeys.posts.detail(id) })
      // Invalidate lists
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.lists() })
      // Redirect to home
      router.push('/')
    },
  })
}

