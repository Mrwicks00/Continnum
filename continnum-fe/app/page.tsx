"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="min-h-screen bg-linear-to-b from-background to-card">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
        <div className="text-center space-y-8">
          <h1 className="text-4xl md:text-6xl font-bold text-balance leading-tight">
            Real-time Money Streaming on Base
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground text-balance max-w-2xl mx-auto">
            Stream payments per second for salaries, subscriptions, and more.
            Cancel anytime and pay only for time used.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
            <Link href="/create">
              <Button size="lg" className="bg-primary hover:bg-primary/90">
                Create Stream
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="outline">
                View Dashboard
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mt-20">
          <div className="stream-card">
            <div className="text-3xl mb-3">⚡</div>
            <h3 className="text-xl font-semibold mb-2">Real-time Streaming</h3>
            <p className="text-muted-foreground">
              Money flows per second with live balance updates and instant
              visibility
            </p>
          </div>

          <div className="stream-card">
            <div className="text-3xl mb-3">💰</div>
            <h3 className="text-xl font-semibold mb-2">
              Pay Only for Time Used
            </h3>
            <p className="text-muted-foreground">
              Cancel anytime and receive refunds for unused funds automatically
            </p>
          </div>

          <div className="stream-card">
            <div className="text-3xl mb-3">🔒</div>
            <h3 className="text-xl font-semibold mb-2">Secure & Transparent</h3>
            <p className="text-muted-foreground">
              Smart contract powered with complete transaction visibility on
              Base
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
