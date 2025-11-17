'use client'

import { useState } from 'react'
import { useCreatePost } from '@/lib/hooks/use-create-post'
import { Header } from '@/components/header'

export default function SubmitPage() {
  const [type, setType] = useState<'story' | 'ask' | 'show' | 'job'>('story')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const createPost = useCreatePost()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim()) {
      alert('Title is required')
      return
    }

    if (type === 'story' && !url.trim()) {
      alert('URL is required for story posts')
      return
    }

    if ((type === 'ask' || type === 'show') && !text.trim()) {
      alert('Text is required for ask/show posts')
      return
    }

    createPost.mutate({
      type,
      title: title.trim(),
      url: type === 'story' ? url.trim() : undefined,
      text: (type === 'ask' || type === 'show') ? text.trim() : undefined,
    })
  }

  return (
    <div className="bg-background">
      <main className="mx-auto max-w-7xl pt-2">
        <Header />
        <div className="bg-card p-4 mt-4">
          <h1 className="text-lg font-semibold mb-4">Submit</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'story' | 'ask' | 'show' | 'job')}
                className="w-full p-2 border border-border rounded text-sm"
              >
                <option value="story">Story</option>
                <option value="ask">Ask HN</option>
                <option value="show">Show HN</option>
                <option value="job">Job</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-2 border border-border rounded text-sm"
                required
              />
            </div>

            {type === 'story' && (
              <div>
                <label className="block text-sm font-medium mb-1">URL *</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full p-2 border border-border rounded text-sm"
                  required
                />
              </div>
            )}

            {(type === 'ask' || type === 'show') && (
              <div>
                <label className="block text-sm font-medium mb-1">Text *</label>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full p-2 border border-border rounded text-sm resize-none"
                  rows={6}
                  required
                />
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={createPost.isPending}
                className="px-4 py-2 bg-primary text-primary-foreground rounded hover:opacity-80 disabled:opacity-50"
              >
                {createPost.isPending ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}

