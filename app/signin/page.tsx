'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'
import { Header } from '@/components/header'

export default function SignInPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Look up user by username or email
      let email = username
      
      // If it doesn't look like an email, try to look it up as username
      if (!username.includes('@')) {
        const lookupResponse = await fetch(`/api/user/lookup?identifier=${encodeURIComponent(username)}`)
        if (lookupResponse.ok) {
          const lookupData = await lookupResponse.json()
          email = lookupData.email
        } else {
          setError('User not found')
          setLoading(false)
          return
        }
      }

      const result = await authClient.signIn.email({
        email,
        password,
      })

      if (result.error) {
        setError(result.error.message || 'Failed to sign in')
      } else {
        router.push('/')
        router.refresh()
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-background min-h-screen max-w-7xl mx-auto pt-2">
      <Header />
      <main className="mx-auto max-w-7xl pt-8 px-4">
        <div className="max-w-md mx-auto">
          <Link 
            href="/"
            className="inline-flex items-center text-sm text-foreground hover:opacity-80 mb-4"
          >
            <span className="mr-1">←</span> back
          </Link>
          
          <h1 className="text-xl font-bold mb-4">Login</h1>
          
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="username" className="text-sm">
                username:
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full border border-input bg-background text-sm focus:outline-none"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="password" className="text-sm">
                password:
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full border border-input bg-background text-sm focus:outline-none"
              />
            </div>

            {error && (
              <div className="text-sm text-destructive">{error}</div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="text-sm disabled:opacity-50"
            >
              {loading ? 'logging in...' : 'login'}
            </button>
          </form>

          <div className="mt-4">
            <Link 
              href="/signup" 
              className="text-sm text-primary hover:underline"
            >
              Create Account
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

