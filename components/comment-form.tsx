'use client'

import { useState } from 'react'
import { useCreateComment } from '@/lib/hooks/use-create-comment'

interface CommentFormProps {
  postId: string
  parentId?: string
  onSuccess?: () => void
}

export function CommentForm({ postId, parentId, onSuccess }: CommentFormProps) {
  const [text, setText] = useState('')
  const createComment = useCreateComment(postId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return

    createComment.mutate(
      {
        postId,
        parentId,
        text: text.trim(),
      },
      {
        onSuccess: () => {
          setText('')
          onSuccess?.()
        },
      }
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Submit on Cmd/Ctrl + Enter
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      if (text.trim() && !createComment.isPending) {
        // Trigger submit by calling the mutation directly
        createComment.mutate(
          {
            postId,
            parentId,
            text: text.trim(),
          },
          {
            onSuccess: () => {
              setText('')
              onSuccess?.()
            },
          }
        )
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={parentId ? 'Reply...' : 'Add a comment...'}
        className="w-full p-2 border border-border rounded text-sm resize-none"
        rows={4}
        disabled={createComment.isPending}
      />
      <div className="mt-2 flex justify-end gap-2">
        <button
          type="submit"
          disabled={!text.trim() || createComment.isPending}
          className="px-3 py-1 text-xs bg-primary text-primary-foreground rounded hover:opacity-80 disabled:opacity-50"
        >
          {createComment.isPending ? 'Posting...' : 'Post'}
        </button>
      </div>
    </form>
  )
}

