'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/header'
import { format } from 'date-fns'

interface UserData {
  id: string
  name: string
  createdAt: string
}

function UserContent() {
  const searchParams = useSearchParams()
  const username = searchParams.get('id')
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!username) {
      setError('Username is required')
      setLoading(false)
      return
    }

    const fetchUser = async () => {
      try {
        const response = await fetch(`/api/user?id=${encodeURIComponent(username)}`)
        if (!response.ok) {
          const data = await response.json()
          setError(data.error || 'User not found')
          return
        }
        const data = await response.json()
        setUserData(data)
      } catch (err) {
        setError('Failed to load user')
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [username])

  if (loading) {
    return (
      <div className="bg-background min-h-screen">
        <Header />
        <main className="mx-auto max-w-7xl pt-8 px-4">
          <div className="text-sm">loading...</div>
        </main>
      </div>
    )
  }

  if (error || !userData) {
    return (
      <div className="bg-background min-h-screen">
        <Header />
        <main className="mx-auto max-w-7xl pt-8 px-4">
          <div className="text-sm text-destructive">{error || 'User not found'}</div>
        </main>
      </div>
    )
  }

  return (
    <div className="bg-background min-h-screen">
      <Header />
      <main className="mx-auto max-w-7xl pt-8 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="space-y-4">
            <div>
              <span className="text-sm font-semibold">user:</span>{' '}
              <span className="text-sm">{userData.name}</span>
            </div>
            
            <div>
              <span className="text-sm font-semibold">created:</span>{' '}
              <span className="text-sm">
                {format(new Date(userData.createdAt), 'MMMM d, yyyy')}
              </span>
            </div>

            <div>
              <span className="text-sm font-semibold">karma:</span>{' '}
              <span className="text-sm">1</span>
            </div>

            <div>
              <label htmlFor="about" className="block text-sm font-semibold mb-1">
                about:
              </label>
              <textarea
                id="about"
                rows={4}
                className="w-full px-3 py-2 border border-input bg-background rounded text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder=""
              />
            </div>

            <div className="pt-4 space-y-2">
              <div>
                <Link href={`/user?id=${userData.name}`} className="text-sm text-primary hover:underline">
                  submissions
                </Link>
              </div>
              <div>
                <Link href={`/user?id=${userData.name}`} className="text-sm text-primary hover:underline">
                  comments
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function UserPage() {
  return (
    <Suspense fallback={
      <div className="bg-background min-h-screen">
        <Header />
        <main className="mx-auto max-w-7xl pt-8 px-4">
          <div className="text-sm">loading...</div>
        </main>
      </div>
    }>
      <UserContent />
    </Suspense>
  )
}

