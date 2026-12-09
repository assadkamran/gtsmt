'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

type Theme = 'light' | 'dark'

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light')

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('gtsmt-theme', next) } catch {}
    setTheme(next)
  }

  const label = theme === 'dark' ? 'Switch to day mode' : 'Switch to night mode'
  const Icon = theme === 'dark' ? Sun : Moon

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={theme === 'dark'}
      title={label}
      onClick={toggle}
      className="flex size-11 items-center justify-center rounded-control border border-line text-dark-900 transition-colors hover:bg-surface"
    >
      <Icon aria-hidden className="size-5" />
    </button>
  )
}
