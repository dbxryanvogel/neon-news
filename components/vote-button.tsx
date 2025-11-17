'use client'

import { useState, useEffect } from 'react'
import { useVote } from '@/lib/hooks/use-vote'
import { useDeleteVote } from '@/lib/hooks/use-delete-vote'

interface VoteButtonProps {
  postId?: string
  commentId?: string
  userVoted?: boolean
  points: number
  className?: string
}

export function VoteButton({ postId, commentId, userVoted, points, className }: VoteButtonProps) {
  const voteMutation = useVote()
  const deleteVoteMutation = useDeleteVote()
  const [error, setError] = useState<string | null>(null)

  // Clear error when mutations change
  useEffect(() => {
    if (!voteMutation.isError && !deleteVoteMutation.isError) {
      setError(null)
    }
  }, [voteMutation.isError, deleteVoteMutation.isError])

  // Extract error message from mutations
  useEffect(() => {
    const mutationError = voteMutation.error || deleteVoteMutation.error
    if (mutationError) {
      const errorMessage = mutationError instanceof Error 
        ? mutationError.message 
        : 'Failed to vote'
      setError(errorMessage)
      
      // Auto-clear error after 5 seconds
      const timer = setTimeout(() => setError(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [voteMutation.error, deleteVoteMutation.error])

  const handleClick = () => {
    setError(null) // Clear any previous error
    
    if (userVoted) {
      if (postId) {
        deleteVoteMutation.mutate({ postId })
      } else if (commentId) {
        deleteVoteMutation.mutate({ commentId })
      }
    } else {
      if (postId) {
        voteMutation.mutate({ postId })
      } else if (commentId) {
        voteMutation.mutate({ commentId })
      }
    }
  }

  const isLoading = voteMutation.isPending || deleteVoteMutation.isPending

  return (
    <div className="relative flex-shrink-0">
      <button
        onClick={handleClick}
        disabled={isLoading}
        className={className}
        aria-label={userVoted ? 'Remove vote' : 'Upvote'}
        title={error || undefined}
      >
        <span className={userVoted ? 'text-primary' : 'text-muted-foreground'}>
          ▲
        </span>
      </button>
      {error && (
        <div 
          className="absolute left-0 top-full mt-1 z-50 bg-background border border-destructive text-destructive text-xs px-2 py-1 rounded whitespace-nowrap shadow-md"
          style={{ minWidth: 'max-content', maxWidth: '200px' }}
        >
          {error}
        </div>
      )}
    </div>
  )
}

