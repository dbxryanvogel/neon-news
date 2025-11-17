interface PostItemProps {
  id: number
  rank: number
  title: string
  domain: string
  points: number
  user: string
  time: string
  comments: number
}

export function PostItem({
  rank,
  title,
  domain,
  points,
  user,
  time,
  comments,
}: PostItemProps) {
  return (
    <div className="py-1 text-sm bg-card">
      <div className="flex items-start gap-1">
        <span className="w-6 flex-shrink-0 text-muted-foreground text-right mt-0.5">
          {rank}.
        </span>
        <button
          type="button"
          className="mt-0.5 text-muted-foreground hover:text-primary leading-none"
          aria-label="Upvote"
        >
          ▲
        </button>
        <div className="flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <a href="#" className="text-foreground hover:text-primary font-medium">
                {title}
              </a>
              {domain && (
                <span className="ml-1 text-muted-foreground">
                  ({domain})
                </span>
              )}
            </div>
          </div>
          <div className="-mt-1 flex flex-wrap gap-1 text-[0.7rem] text-muted-foreground">
            <span className="text-foreground">{points} points</span>
            <span>by {user}</span>
            <span>{time}</span>
            <span>|</span>
            <a href="#" className="text-primary hover:text-primary/80">
              {comments} comment{comments !== 1 ? 's' : ''}
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
