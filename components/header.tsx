import React from 'react'

export function Header() {
  const navItems = ['new', 'past', 'comments', 'ask', 'show', 'jobs', 'submit']

  return (
    <header className="bg-primary text-primary-foreground sticky top-0 z-50 border-b border-primary/20">
      <div className="mx-auto max-w-7xl px-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <img 
                src="/neon-icon.png" 
                alt="Neon News" 
                className="w-4 h-4 mr-[]"
              />
              <span className="text-sm font-semibold">Neon News</span>
            </div>
            <nav className="hidden sm:flex items-center gap-0.5">
              {navItems.map((item, index) => (
                <React.Fragment key={item}>
                  <a
                    href={`#${item}`}
                    className="px-1.5 py-0.5 text-sm hover:opacity-80 transition-opacity"
                  >
                    {item}
                  </a>
                  {index < navItems.length - 1 && (
                    <span className="text-sm opacity-50">|</span>
                  )}
                </React.Fragment>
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
