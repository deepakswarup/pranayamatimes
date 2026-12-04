import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Mountain, Wind, ShieldCheck, Heart, BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "About Pranayama Times | Conscious Breathing & Lineage",
  description:
    "Learn about the mission, philosophy, and dedication of Pranayama Times to accessible, classical conscious breathing.",
  alternates: {
    canonical: "/about",
  },
};

export default function AboutPage() {
  return (
    <div className="pt-28 sm:pt-36 pb-20 space-y-16 sm:space-y-24">
      {/* 1. Header */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 bg-[#FAF7F2] text-[#263F35] border border-[#D6C6A5] px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase">
            <Mountain className="w-3.5 h-3.5 text-[#82947A]" />
            <span>Independent Sadhana Platform</span>
          </div>

          <h1 className="font-serif font-bold text-4xl sm:text-5xl lg:text-6xl text-[#263F35] leading-tight">
            Rooted in Vedic Tradition. Made for Everyday Life.
          </h1>

          <p className="text-[#355245] text-lg sm:text-xl leading-relaxed font-normal">
            Pranayama Times is an independent digital publication and sadhana platform dedicated to authentic yogic pranayama, autonomic nervous system science, and meditative quietude.
          </p>
        </div>
      </section>

      {/* 2. Three Core Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FAF7F2] border border-[#D6C6A5] rounded-3xl p-6 sm:p-10 lg:p-16 space-y-8 sm:space-y-10">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#82947A] block">
              Our Foundations
            </span>
            <h2 className="font-serif font-bold text-2xl sm:text-4xl text-[#263F35]">
              How Pranayama Times Serves Your Practice
            </h2>
            <p className="text-[#355245] text-sm sm:text-base leading-relaxed">
              We provide deliberate, distraction-free instruments designed to support both beginning breathwork practitioners and seasoned meditators:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Dedicated Timer Instrument Card */}
            <div className="bg-[#EDE8DC] p-6 sm:p-8 rounded-2xl border border-[#82947A]/60 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#263F35] uppercase tracking-wider">
                    Digital Practice Instrument
                  </span>
                  <span className="text-xs font-serif italic text-[#82947A]">Free PWA</span>
                </div>
                <h3 className="font-serif font-bold text-2xl text-[#263F35]">
                  Dedicated Pranayama Timer
                </h3>
                <p className="text-sm text-[#355245] leading-relaxed">
                  Audio-guided with acoustic temple bells and Tibetan gongs, designed for closed-eye practice without screens, advertisements, or subscription paywalls. Runs fully offline on iOS, Android, and Desktop.
                </p>
              </div>

              <div className="pt-4 border-t border-[#D6C6A5]/50">
                <Link
                  href="/practice"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#263F35] hover:text-[#82947A] transition-colors"
                >
                  <span>Open Pranayama Timer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Editorial Publication Card */}
            <div className="bg-[#EDE8DC] p-6 sm:p-8 rounded-2xl border border-[#D6C6A5] space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#82947A] uppercase tracking-wider">
                    Editorial Journal
                  </span>
                  <span className="text-xs font-serif italic text-[#263F35]">Research &amp; Lineage</span>
                </div>
                <h3 className="font-serif font-bold text-2xl text-[#263F35]">
                  Breath Science &amp; Philosophy
                </h3>
                <p className="text-sm text-[#355245] leading-relaxed">
                  Reflections at the intersection of autonomic neuroscience, vagal nerve modulation, and classical yogic texts. Comprehensive guides explaining ratio breathing, kumbhaka retention, and witness awareness.
                </p>
              </div>

              <div className="pt-4 border-t border-[#D6C6A5]/50">
                <Link
                  href="/journal"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#263F35] hover:text-[#82947A] transition-colors"
                >
                  <span>Explore the Journal</span>
                  <BookOpen className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Philosophy & Lineage */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 relative h-72 sm:h-96 rounded-3xl overflow-hidden bg-[#FAF7F2] border border-[#D6C6A5]">
            <Image
              src="https://images.unsplash.com/photo-1545389336-cf090694435e?auto=format&fit=crop&w=1000&q=80"
              alt="Quiet mountain sanctuary"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="lg:col-span-6 space-y-4 sm:space-y-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#82947A] block">
              Core Philosophy
            </span>
            <h2 className="font-serif font-bold text-2xl sm:text-4xl text-[#263F35] leading-tight">
              A Quiet Refuge From Digital Velocity.
            </h2>
            <p className="text-[#355245] text-sm sm:text-base leading-relaxed">
              At Pranayama Times, we view conscious breathing not as another biometric habit to optimize or display on a leaderboard, but as a sacred return to effortless presence.
            </p>
            <p className="text-[#355245] text-sm sm:text-base leading-relaxed">
              When breath is smoothed and prolonged without force, mental turbulence naturally settles. We believe that regular, quiet daily breathing practice is the most direct, accessible vehicle for cultivating lasting calm in the modern world.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                href="/practice"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#263F35] hover:bg-[#1A2D25] text-[#FAF7F2] px-6 py-3 rounded-xl font-medium text-sm transition-colors text-center"
              >
                <span>Open Practice Timer</span>
                <ArrowRight className="w-4 h-4 text-[#D6C6A5]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Three Guiding Principles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="bg-[#FAF7F2] p-6 sm:p-8 rounded-3xl border border-[#D6C6A5] space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EDE8DC] border border-[#D6C6A5] flex items-center justify-center">
              <Wind className="w-5 h-5 text-[#263F35]" />
            </div>
            <h3 className="font-serif font-bold text-xl text-[#263F35]">Closed-Eye Practice</h3>
            <p className="text-sm text-[#355245] leading-relaxed">
              Pranayama draws attention inward (*pratyahara*). Our timer is designed to be experienced with eyes closed, guided by gentle acoustic bell transitions.
            </p>
          </div>

          <div className="bg-[#FAF7F2] p-6 sm:p-8 rounded-3xl border border-[#D6C6A5] space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EDE8DC] border border-[#D6C6A5] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#263F35]" />
            </div>
            <h3 className="font-serif font-bold text-xl text-[#263F35]">Ancient Lineage</h3>
            <p className="text-sm text-[#355245] leading-relaxed">
              Sequences adhere strictly to traditional Hatha yoga canons: 6 classic stages, balanced ratios, and essential witness pauses between rounds.
            </p>
          </div>

          <div className="bg-[#FAF7F2] p-6 sm:p-8 rounded-3xl border border-[#D6C6A5] space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EDE8DC] border border-[#D6C6A5] flex items-center justify-center">
              <Heart className="w-5 h-5 text-[#263F35]" />
            </div>
            <h3 className="font-serif font-bold text-xl text-[#263F35]">Free &amp; Unfettered</h3>
            <p className="text-sm text-[#355245] leading-relaxed">
              No subscription paywalls, no tracking algorithms, and no account barriers. Breathwork belongs to all sincere practitioners unconditionally.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
