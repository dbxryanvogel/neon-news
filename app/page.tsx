'use client'

import { Header } from '@/components/header'
import { PostsList } from '@/components/posts-list'

export default function Home() {
  return (
    <div className="bg-background">
      <main className="mx-auto max-w-7xl pt-2">
        <Header />
        <PostsList />
      </main>
    </div>
  )
}
