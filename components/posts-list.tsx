'use client'

import { usePosts } from '@/lib/hooks/use-posts'
import { PostItem } from './post-item'
import { useEffect, useRef } from 'react'
import { PostFilters } from '@/lib/api/query-keys'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import { PaginatedResponse, Post } from '@/lib/types/api'

interface PostsListProps {
  filters?: PostFilters
  placeholderData?: PaginatedResponse<Post>
}

export function PostsList({ filters = {}, placeholderData }: PostsListProps) {
  const queryClient = useQueryClient()
  
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status,
  } = usePosts(filters, { placeholderData })

  const loadMoreRef = useRef<HTMLDivElement>(null)
  const prefetchingRef = useRef(false)

  // Prefetch next pages ahead when we have data loaded
  useEffect(() => {
    if (!data?.pages || data.pages.length === 0 || isFetchingNextPage || prefetchingRef.current) return
    
    const loadedPages = data.pages.length
    const targetPages = 5 // Keep 5 pages loaded ahead
    const pagesToPrefetch = targetPages - loadedPages
    
    // Prefetch additional pages if we have fewer than target
    if (pagesToPrefetch > 0 && hasNextPage) {
      prefetchingRef.current = true
      
      // Prefetch pages one at a time, waiting for each to complete
      const prefetchNext = async () => {
        if (!hasNextPage || isFetchingNextPage) {
          prefetchingRef.current = false
          return
        }
        
        try {
          await fetchNextPage()
          
          // Check if we need to prefetch more
          const currentData = queryClient.getQueryData(queryKeys.posts.list(filters)) as any
          const currentPages = currentData?.pages?.length || 0
          
          if (currentPages < targetPages && hasNextPage) {
            // Small delay before next prefetch
            setTimeout(prefetchNext, 100)
          } else {
            prefetchingRef.current = false
          }
        } catch {
          prefetchingRef.current = false
        }
      }
      
      // Start prefetching
      setTimeout(prefetchNext, 100)
    } else {
      prefetchingRef.current = false
    }
  }, [data?.pages, hasNextPage, fetchNextPage, isFetchingNextPage, filters, queryClient])

  // Trigger fetch earlier (200px before visible) for smoother scrolling
  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage()
        }
      },
      { threshold: 0.1, rootMargin: '300px' } // Trigger 300px before element is visible
    )

    const currentRef = loadMoreRef.current
    if (currentRef) {
      observer.observe(currentRef)
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef)
      }
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  // Show loading only if we don't have data
  if (!data?.pages?.length) {
    return (
      <div className="bg-card">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="py-1 text-sm bg-card animate-pulse">
            <div className="flex items-start gap-1">
              <div className="w-6 h-4 bg-muted rounded" />
              <div className="w-4 h-4 bg-muted rounded" />
              <div className="flex-1">
                <div className="h-4 bg-muted rounded w-3/4 mb-1" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="bg-card p-4 text-center text-muted-foreground">
        Failed to load posts. Please try again.
      </div>
    )
  }

  // Flatten all posts from pages and deduplicate by ID
  const allPosts = data?.pages.flatMap((page) => page.data) || []
  const uniquePosts = Array.from(
    new Map(allPosts.map((post) => [post.id, post])).values()
  )
  let rank = 1

  return (
    <div className="bg-card">
      {uniquePosts.map((post) => (
        <PostItem key={post.id} post={post} rank={rank++} />
      ))}
      {hasNextPage && (
        <div ref={loadMoreRef} className="py-4 text-center text-muted-foreground text-sm">
          {isFetchingNextPage ? 'Loading more...' : 'Scroll for more'}
        </div>
      )}
    </div>
  )
}
