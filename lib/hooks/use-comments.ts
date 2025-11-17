import { useQuery } from '@tanstack/react-query'
import { fetchComments } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { Comment } from '@/lib/types/api'

export function useComments(postId: string) {
  return useQuery({
    queryKey: queryKeys.comments.list(postId),
    queryFn: () => fetchComments(postId),
    enabled: !!postId,
    staleTime: 30_000, // 30 seconds
  })
}

