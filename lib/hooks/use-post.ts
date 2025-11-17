import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchPost, fetchComments } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { Post } from '@/lib/types/api'

export function usePost(id: string) {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: queryKeys.posts.detail(id),
    queryFn: () => fetchPost(id),
    enabled: !!id,
    staleTime: 60_000, // 1 minute for single post
    // Prefetch comments when post is fetched
    onSuccess: (data) => {
      queryClient.prefetchQuery({
        queryKey: queryKeys.comments.list(id),
        queryFn: () => fetchComments(id),
      })
    },
  })
}

