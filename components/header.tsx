'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import { fetchPosts } from '@/lib/api/client'
import { authClient } from '@/lib/auth-client'

export function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data: session } = authClient.useSession()
  const navItems = [
    { label: 'new', href: '/', filter: null },
    { label: 'past', href: '/', filter: null }, // TODO: Implement past filter
    { label: 'comments', href: '/', filter: null }, // TODO: Implement comments filter
    { label: 'ask', href: '/', filter: 'ask' },
    { label: 'show', href: '/', filter: 'show' },
    { label: 'jobs', href: '/', filter: 'job' },
    { label: 'submit', href: '/submit', filter: null },
  ]

  const handleMouseEnter = (filter: 'story' | 'ask' | 'show' | 'job' | null) => {
    if (filter && pathname === '/') {
      // Prefetch filtered posts on hover
      queryClient.prefetchInfiniteQuery({
        queryKey: queryKeys.posts.list({ type: filter }),
        queryFn: ({ pageParam }) =>
          fetchPosts({
            type: filter,
            cursor: pageParam as string | null,
          }),
        initialPageParam: null as string | null,
        staleTime: 30_000,
      })
    }
  }

  return (
    <header className="bg-primary text-primary-foreground sticky top-0 z-50 border-b border-primary/20" style={{ fontFamily: "'ES Build Neutral', sans-serif" }}>
      <div className="mx-auto max-w-7xl px-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <Link href="/">
                <img 
                  src="/neon-icon.png" 
                  alt="Neon News" 
                  className="w-4 h-4 mr-[]"
                />
              </Link>
              <Link href="/" className="text-sm font-semibold hover:opacity-80">
                Neon News
              </Link>
            </div>
            <nav className="hidden sm:flex items-center gap-0.5">
              {navItems.map((item, index) => (
                <React.Fragment key={item.label}>
                  <Link
                    href={item.href}
                    onMouseEnter={() => handleMouseEnter(item.filter)}
                    className="px-1.5 py-0.5 text-sm hover:opacity-80 transition-opacity"
                  >
                    {item.label}
                  </Link>
                  {index < navItems.length - 1 && (
                    <span className="text-sm opacity-50">|</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>
          {session?.user ? (
            <div className="flex items-center gap-2">
              <Link 
                href={`/user?id=${session.user.name}`}
                className="text-xs hover:opacity-80 transition-opacity"
              >
                {session.user.name}
              </Link>
              <span className="text-xs opacity-50">|</span>
              <button 
                onClick={async () => {
                  await authClient.signOut()
                  router.push('/')
                  router.refresh()
                }}
                className="text-xs hover:opacity-80 transition-opacity"
              >
                logout
              </button>
            </div>
          ) : (
            <Link 
              href="/signin"
              className="text-xs hover:opacity-80 transition-opacity"
            >
              login
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
