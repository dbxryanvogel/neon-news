'use client'

import { usePost } from '@/lib/hooks/use-post'
import { useComments } from '@/lib/hooks/use-comments'
import { CommentTree } from '@/components/comment-tree'
import { CommentForm } from '@/components/comment-form'
import { VoteButton } from '@/components/vote-button'
import { Header } from '@/components/header'
import { formatDistanceToNow } from 'date-fns'
import { use, Suspense } from 'react'
import { Post } from '@/lib/types/api'

function PostContent({ id }: { id: string }) {
  const { data: post, isLoading: postLoading, error: postError } = usePost(id)
  const { data: commentsData, isLoading: commentsLoading } = useComments(id)

  if (postLoading) {
    return (
      <div className="bg-background">
        <main className="mx-auto max-w-7xl pt-2">
          <Header />
          <div className="px-4">
            <div className="bg-card p-4 animate-pulse">
              <div className="h-6 bg-muted rounded w-3/4 mb-2" />
              <div className="h-4 bg-muted rounded w-1/2" />
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (postError || !post) {
    return (
      <div className="bg-background">
        <main className="mx-auto max-w-7xl pt-2">
          <Header />
          <div className="px-4">
            <div className="bg-card p-4 text-center text-muted-foreground">
              Post not found
            </div>
          </div>
        </main>
      </div>
    )
  }

  // TypeScript guard: post is definitely Post type here after null check
  const postData = post as Post
  const domain = postData.url ? new URL(postData.url).hostname.replace('www.', '') : null

  return (
    <div className="bg-background">
      <main className="mx-auto max-w-7xl pt-2">
        <Header />
        <div className="">
          <div className="bg-card p-4">
          <div className="flex items-start gap-2 mb-2">
            <VoteButton
              postId={postData.id}
              userVoted={postData.userVoted}
              points={postData.points}
              className="text-sm hover:opacity-80 transition-opacity"
            />
            <div className="flex-1">
              <h1 className="text-lg font-semibold mb-1">{postData.title}</h1>
              {domain && (
                <div className="text-sm text-muted-foreground mb-2">
                  <a href={postData.url!} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                    {domain}
                  </a>
                </div>
              )}
              {postData.text && (
                <div className="text-sm text-foreground whitespace-pre-wrap mb-2">{postData.text}</div>
              )}
              <div className="text-xs text-muted-foreground">
                <span>{postData.points} points</span>
                {' '}
                <span>by {postData.authorName}</span>
                {' '}
                <span>{formatDistanceToNow(new Date(postData.createdAt), { addSuffix: true })}</span>
                {' '}
                <span>| {postData.commentCount} comment{postData.commentCount !== 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card p-4">
          <h2 className="text-sm font-semibold mb-4">Comments</h2>
          <CommentForm postId={postData.id} />
          {commentsLoading ? (
            <div className="mt-4 text-sm text-muted-foreground">Loading comments...</div>
          ) : commentsData?.comments && commentsData.comments.length > 0 ? (
            <div className="mt-4">
              <CommentTree comments={commentsData.comments} postId={postData.id} />
            </div>
          ) : (
            <div className="mt-4 text-sm text-muted-foreground">No comments yet.</div>
          )}
        </div>
        </div>
      </main>
    </div>
  )
}

export default function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)

  return (
    <Suspense fallback={
      <div className="bg-background">
        <main className="mx-auto max-w-7xl pt-2">
          <Header />
          <div className="">
            <div className="bg-card p-4 animate-pulse">
              <div className="h-6 bg-muted rounded w-3/4 mb-2" />
              <div className="h-4 bg-muted rounded w-1/2" />
            </div>
          </div>
        </main>
      </div>
    }>
      <PostContent id={id} />
    </Suspense>
  )
}

