'use client'

import { Post } from '@/lib/types/api'
import { PostLink } from './post-link'
import { VoteButton } from './vote-button'
import { formatDistanceToNow } from 'date-fns'

interface PostItemProps {
  post: Post
  rank: number
}

export function PostItem({ post, rank }: PostItemProps) {
  const domain = post.url ? new URL(post.url).hostname.replace('www.', '') : null

  return (
    <div className="py-1 text-sm bg-card">
      <div className="flex items-start gap-1">
        <span className="w-6 flex-shrink-0 text-muted-foreground text-right mt-0.5">
          {rank}.
        </span>
        <VoteButton
          postId={post.id}
          userVoted={post.userVoted}
          points={post.points}
          className="mt-0.5 text-muted-foreground hover:text-primary leading-none"
        />
        <div className="flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <PostLink
                href={`/posts/${post.id}`}
                postId={post.id}
                className="text-foreground hover:text-primary font-medium"
              >
                {post.title}
              </PostLink>
              {domain && (
                <span className="ml-1 text-muted-foreground">
                  ({domain})
                </span>
              )}
            </div>
          </div>
          <div className="-mt-1 flex flex-wrap gap-1 text-[0.7rem] text-muted-foreground">
            <span className="text-foreground">{post.points} points</span>
            <span>by {post.authorName}</span>
            <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
            <span>|</span>
            <PostLink
              href={`/posts/${post.id}`}
              postId={post.id}
              className="text-primary hover:text-primary/80"
            >
              {post.commentCount} comment{post.commentCount !== 1 ? 's' : ''}
            </PostLink>
          </div>
        </div>
      </div>
    </div>
  )
}
