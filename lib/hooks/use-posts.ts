import { useInfiniteQuery } from '@tanstack/react-query'
import { fetchPosts } from '@/lib/api/client'
import { queryKeys, PostFilters } from '@/lib/api/query-keys'
import { PaginatedResponse, Post } from '@/lib/types/api'

interface UsePostsOptions {
  placeholderData?: PaginatedResponse<Post>
  refetchOnMount?: boolean | 'always'
}

export function usePosts(filters: PostFilters = {}, options?: UsePostsOptions) {
  return useInfiniteQuery({
    queryKey: queryKeys.posts.list(filters),
    queryFn: ({ pageParam }) =>
      fetchPosts({
        ...filters,
        cursor: pageParam,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: null as string | null,
    // Use placeholderData instead of initialData - it won't override existing cache
    placeholderData: options?.placeholderData
      ? {
          pages: [options.placeholderData],
          pageParams: [null],
        }
      : undefined,
    refetchOnMount: options?.refetchOnMount,
  })
}

