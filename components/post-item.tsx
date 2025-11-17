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
    <div className="border-b border-border py-1.5 px-3 text-xs bg-card">
      <div className="flex gap-1.5">
        <span className="w-6 flex-shrink-0 text-muted-foreground">{rank}.</span>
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
          <div className="mt-0.5 flex flex-wrap gap-1 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{points} points</span>
            <span>by {user}</span>
            <span>{time}</span>
            <a href="#" className="text-primary hover:text-primary/80">
              {comments} comment{comments !== 1 ? 's' : ''}
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
