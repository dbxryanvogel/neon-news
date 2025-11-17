import { Header } from '@/components/header'
import { PostsList } from '@/components/posts-list'

export const metadata = {
  title: 'Hacker News',
  description: 'The front page of the internet',
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      
      <main className="mx-auto max-w-4xl pt-4">
      <Header />
        <PostsList />
      </main>
    </div>
  )
}
