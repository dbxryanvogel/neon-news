'use client'

import { Header } from '@/components/header'
import { PostsList } from '@/components/posts-list'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { queryKeys } from '@/lib/api/query-keys'
import { fetchPosts } from '@/lib/api/client'

export default function Home() {
  const queryClient = useQueryClient()

  useEffect(() => {
    // Prefetch first page of posts on mount
    queryClient.prefetchInfiniteQuery({
      queryKey: queryKeys.posts.list({}),
      queryFn: ({ pageParam }) =>
        fetchPosts({
          cursor: pageParam as string | null,
        }),
      initialPageParam: null as string | null,
      staleTime: 30_000,
    })

    // Prefetch "ask" and "show" tabs in background
    queryClient.prefetchInfiniteQuery({
      queryKey: queryKeys.posts.list({ type: 'ask' }),
      queryFn: ({ pageParam }) =>
        fetchPosts({
          type: 'ask',
          cursor: pageParam as string | null,
        }),
      initialPageParam: null as string | null,
      staleTime: 30_000,
    })

    queryClient.prefetchInfiniteQuery({
      queryKey: queryKeys.posts.list({ type: 'show' }),
      queryFn: ({ pageParam }) =>
        fetchPosts({
          type: 'show',
          cursor: pageParam as string | null,
        }),
      initialPageParam: null as string | null,
      staleTime: 30_000,
    })
  }, [queryClient])

  return (
    <div className="bg-background">
      <main className="mx-auto max-w-7xl pt-2">
        <Header />
        <PostsList />
      </main>
    </div>
  )
}
