"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"

export function Navigation() {
  return (
    <nav className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-50 bg-background/80 supports-backdrop-filter:bg-background/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <Link
          href="/"
          className="text-2xl font-bold bg-linear-to-r from-primary to-secondary bg-clip-text text-transparent"
        >
          Continuum
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <Link href="/create" className="hover:text-foreground transition-colors">
            Create Stream
          </Link>
          <Link href="/dashboard" className="hover:text-foreground transition-colors">
            Dashboard
          </Link>
          <Link href="/about" className="hover:text-foreground transition-colors">
            About
          </Link>
          <Link href="/docs" className="hover:text-foreground transition-colors">
            Docs
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/create" className="hidden sm:block">
            <Button size="sm" variant="ghost">
              Get Started
            </Button>
          </Link>
          <appkit-button />
          <Link href="/dashboard" className="hidden sm:block">
            <Button size="sm" className="bg-primary hover:bg-primary/90">
              Launch App
            </Button>
          </Link>
        </div>
      </div>
    </nav>
  )
}

