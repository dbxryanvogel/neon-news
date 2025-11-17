'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'
import { Header } from '@/components/header'

export default function SignUpPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Require email for signup
      const userEmail = email || `${username}@example.com`
      
      const result = await authClient.signUp.email({
        email: userEmail,
        password,
        name: username,
      })

      if (result.error) {
        setError(result.error.message || 'Failed to create account')
      } else {
        // Auto sign in after signup
        const signInResult = await authClient.signIn.email({
          email: userEmail,
          password,
        })
        
        if (signInResult.error) {
          setError('Account created but failed to sign in. Please try logging in.')
        } else {
          router.push('/')
          router.refresh()
        }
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
          
          <h1 className="text-xl font-bold mb-4">Create Account</h1>
          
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
              <label htmlFor="email" className="text-sm">
                email:
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-input bg-background text-sm focus:outline-none"
                placeholder="optional"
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
              {loading ? 'creating...' : 'create account'}
            </button>
          </form>

          <div className="mt-4">
            <Link 
              href="/signin" 
              className="text-sm text-primary hover:underline"
            >
              Login
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

