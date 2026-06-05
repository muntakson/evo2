'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { Dna, FlaskConical, Search, ListTodo, LogOut, User, GraduationCap, Hexagon, BookOpen, Sparkles, BarChart3, Globe, FolderOpen, ChevronDown } from 'lucide-react'

export function Navigation() {
  const pathname = usePathname()
  const { user, isAuthenticated, logout } = useAuth()
  const [learnOpen, setLearnOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLearnOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Close dropdown on route change
  useEffect(() => {
    setLearnOpen(false)
  }, [pathname])

  const publicNavItems = [
    { href: '/', label: 'Home', icon: Dna },
  ]

  const authNavItems = [
    { href: '/projects', label: 'Projects', icon: FolderOpen },
    { href: '/variants', label: 'Predict', icon: FlaskConical },
    { href: '/genes', label: 'Genes', icon: Search },
    { href: '/analysis', label: 'Analysis', icon: BarChart3 },
    { href: '/visualize', label: 'Visualize', icon: Globe },
    { href: '/jobs', label: 'Jobs', icon: ListTodo },
  ]

  const mainNavItems = isAuthenticated
    ? [...publicNavItems, ...authNavItems]
    : publicNavItems

  const learnItems = [
    { href: '/examples', label: 'Examples', icon: BookOpen, desc: 'Pre-configured tutorial examples' },
    { href: '/tutorial', label: '튜토리얼 (Tutorial)', icon: GraduationCap, desc: 'BRCA1 variant analysis tutorial' },
    { href: '/phage-tutorial', label: 'Phage Tutorial', icon: Hexagon, desc: 'Phage genome design walkthrough' },
    { href: '/phage-demo', label: 'Phage Demo', icon: Sparkles, desc: 'Interactive phage generation demo' },
  ]

  const isLearnActive = learnItems.some(item => pathname === item.href)

  return (
    <header className="border-b bg-white">
      <div className="container mx-auto px-4">
        <div className="flex h-14 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <Dna className="w-5 h-5 text-primary" />
            <span>EVO2 Portal</span>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-0.5">
            {mainNavItems.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
                  pathname === href
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-slate-100"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </Link>
            ))}

            {/* Learn & Tutorials Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setLearnOpen(!learnOpen)}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
                  isLearnActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-slate-100"
                )}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Learn
                <ChevronDown className={cn("w-3 h-3 transition-transform", learnOpen && "rotate-180")} />
              </button>

              {learnOpen && (
                <div className="absolute top-full left-0 mt-1 w-64 bg-white rounded-lg border shadow-lg py-1 z-50">
                  {learnItems.map(({ href, label, icon: Icon, desc }) => (
                    <Link
                      key={href}
                      href={href}
                      className={cn(
                        "flex items-start gap-3 px-3 py-2.5 transition-colors",
                        pathname === href
                          ? "bg-primary/5 text-primary"
                          : "text-foreground hover:bg-slate-50"
                      )}
                    >
                      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-sm font-medium">{label}</div>
                        <div className="text-xs text-muted-foreground">{desc}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Auth */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  {user?.username}
                </span>
                <Button variant="ghost" size="sm" onClick={logout}>
                  <LogOut className="w-3.5 h-3.5 mr-1" />
                  Logout
                </Button>
              </>
            ) : (
              <Link href="/login">
                <Button size="sm">Login</Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
