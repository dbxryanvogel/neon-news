'use client'

import { Comment } from '@/lib/types/api'
import { VoteButton } from './vote-button'
import { CommentForm } from './comment-form'
import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'

interface CommentTreeProps {
  comments: Comment[]
  postId: string
  level?: number
}

export function CommentTree({ comments, postId, level = 0 }: CommentTreeProps) {
  const [replyTo, setReplyTo] = useState<string | null>(null)

  if (!comments || comments.length === 0) {
    return null
  }

  return (
    <div className={level > 0 ? 'ml-4 mt-2 border-l border-border pl-2' : ''}>
      {comments.map((comment) => (
        <div key={comment.id} className="mb-4">
          <div className="flex gap-1 items-start">
            <VoteButton
              commentId={comment.id}
              userVoted={comment.userVoted}
              points={comment.points}
              className="text-xs mt-0.5 hover:opacity-80 transition-opacity"
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs text-muted-foreground mb-1">
                <span className="font-semibold text-foreground">{comment.authorName}</span>
                {' '}
                <span>{formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
                {' '}
                <span>| {comment.points} point{comment.points !== 1 ? 's' : ''}</span>
              </div>
              <div className="text-sm text-foreground whitespace-pre-wrap">{comment.text}</div>
              <button
                onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                className="text-xs text-primary hover:opacity-80 mt-1"
              >
                {replyTo === comment.id ? 'Cancel' : 'Reply'}
              </button>
              {replyTo === comment.id && (
                <CommentForm
                  postId={postId}
                  parentId={comment.id}
                  onSuccess={() => setReplyTo(null)}
                />
              )}
            </div>
          </div>
          {comment.children && comment.children.length > 0 && (
            <CommentTree comments={comment.children} postId={postId} level={level + 1} />
          )}
        </div>
      ))}
    </div>
  )
}

