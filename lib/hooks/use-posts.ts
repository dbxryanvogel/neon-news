import { useInfiniteQuery } from '@tanstack/react-query'
import { fetchPosts } from '@/lib/api/client'
import { queryKeys, PostFilters } from '@/lib/api/query-keys'
import { Post } from '@/lib/types/api'

export function usePosts(filters: PostFilters = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.posts.list(filters),
    queryFn: ({ pageParam }) =>
      fetchPosts({
        ...filters,
        cursor: pageParam,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: null as string | null,
  })
}

