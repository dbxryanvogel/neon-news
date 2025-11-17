'use client'

import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import { fetchPost, fetchComments } from '@/lib/api/client'

interface PostLinkProps {
  href: string
  children: React.ReactNode
  postId: string
  className?: string
}

export function PostLink({ href, children, postId, className }: PostLinkProps) {
  const queryClient = useQueryClient()

  const handleMouseEnter = () => {
    // Prefetch post data on hover
    queryClient.prefetchQuery({
      queryKey: queryKeys.posts.detail(postId),
      queryFn: () => fetchPost(postId),
      staleTime: 60_000,
    })

    // Prefetch comments as well
    queryClient.prefetchQuery({
      queryKey: queryKeys.comments.list(postId),
      queryFn: () => fetchComments(postId),
      staleTime: 30_000,
    })
  }

  return (
    <Link href={href} className={className} onMouseEnter={handleMouseEnter}>
      {children}
    </Link>
  )
}

