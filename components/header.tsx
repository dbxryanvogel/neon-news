export function Header() {
  const navItems = ['new', 'past', 'comments', 'ask', 'show', 'jobs', 'submit']

  return (
    <header className="bg-primary text-primary-foreground sticky top-0 z-50 border-b border-primary/20">
      <div className="mx-auto max-w-4xl px-3 py-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <img 
                src="/neon-icon.png" 
                alt="Neon News" 
                className="w-4 h-4 mr-[]"
              />
              <span className="text-xs font-semibold">Neon News</span>
            </div>
            <nav className="hidden sm:flex gap-0.5">
              {navItems.map((item) => (
                <a
                  key={item}
                  href={`#${item}`}
                  className="px-1.5 py-0.5 text-xs hover:opacity-80 transition-opacity"
                >
                  {item}
                </a>
              ))}
            </nav>
          </div>
          <button className="text-xs hover:opacity-80 transition-opacity">
            login
          </button>
        </div>
      </div>
    </header>
  )
}
