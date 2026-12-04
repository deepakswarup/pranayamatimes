import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getPosts } from "@/lib/wordpress/posts";
import { getRetreats } from "@/lib/wordpress/retreats";
import { ArticleCard } from "@/components/ArticleCard";
import { AppCtaSection } from "@/components/AppCtaSection";
import { NewsletterSection } from "@/components/NewsletterSection";
import { AppCtaButton } from "@/components/pwa/AppCtaButton";
import {
  ArrowRight,
  Wind,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from "lucide-react";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const [featuredArticles, ongoingRetreats] = await Promise.all([
    getPosts({ limit: 3 }),
    getRetreats({ limit: 2 }),
  ]);

  return (
    <div className="space-y-24 sm:space-y-32 pb-16">
      {/* SECTION A: HERO */}
      <section className="relative pt-24 sm:pt-32 lg:pt-36 pb-14 sm:pb-20 overflow-hidden">
        {/* Subtle organic background tint */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#FAF7F2] via-[#EDE8DC] to-[#EDE8DC] -z-10" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-6 sm:space-y-8 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-[#FAF7F2] text-[#263F35] border border-[#D6C6A5] px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#82947A]" />
              <span>Classical Breathwork &amp; Sadhana</span>
            </div>

            <h1 className="font-serif font-bold text-3xl sm:text-5xl lg:text-7xl text-[#263F35] tracking-tight leading-[1.12] sm:leading-[1.08]">
              Find Your Stillness, <br />
              <span className="italic font-normal text-[#1A2D25]">
                One Breath at a Time.
              </span>
            </h1>

            <p className="text-[#355245] text-base sm:text-xl leading-relaxed max-w-2xl mx-auto font-normal px-1 sm:px-0">
              Explore the ancient practice of pranayama, deepen your understanding of conscious breathing, and create space for calm in everyday life.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 pt-2 max-w-md sm:max-w-none mx-auto w-full">
              <AppCtaButton
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#263F35] hover:bg-[#1A2D25] text-[#FAF7F2] px-7 sm:px-8 py-3.5 sm:py-4 rounded-2xl font-medium text-base shadow-xs hover:shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263F35]"
              >
                <Wind className="w-4 h-4 text-[#D6C6A5]" />
                <span>Start Breathing</span>
                <ArrowRight className="w-4 h-4 opacity-80" />
              </AppCtaButton>

              <Link
                href="/journal"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FAF7F2] hover:bg-[#F5F1E9] text-[#263F35] border border-[#D6C6A5] px-6 sm:px-7 py-3.5 sm:py-4 rounded-2xl font-medium text-base transition-colors"
              >
                <BookOpen className="w-4 h-4 text-[#82947A]" />
                <span>Explore the Journal</span>
              </Link>
            </div>

            {/* Trust & Lineage Indicators */}
            <div className="pt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-[#82947A] font-medium">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#263F35] shrink-0" />
                <span>Traditional 6-Stage Sequences</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#263F35] shrink-0" />
                <span>Free &amp; Open — No Account Required</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-[#263F35] shrink-0" />
                <span>Closed-Eye Audio Guidance</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B: INTRODUCTION TO PRANAYAMA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FAF7F2] border border-[#D6C6A5] rounded-3xl p-6 sm:p-10 lg:p-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-8 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#82947A]">
                <span>Classical Foundation</span>
              </div>
              <h2 className="font-serif font-bold text-2xl sm:text-4xl lg:text-5xl text-[#263F35] leading-tight">
                Discover the Art of Conscious Breathing.
              </h2>
              <p className="text-[#355245] text-base sm:text-lg leading-relaxed">
                In classical Sanskrit, <em>Prana</em> signifies the subtle vital life current, while <em>Ayama</em> translates to conscious expansion and regulation. Far from mechanical hyperventilation, authentic pranayama is a deliberate, gentle training of the nervous system.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 text-sm text-[#355245]">
                <div className="space-y-1.5">
                  <h4 className="font-serif font-bold text-base sm:text-lg text-[#263F35]">
                    Why Breath Awareness Matters
                  </h4>
                  <p className="leading-relaxed">
                    The respiratory system is the only vital function that is both entirely automatic and under conscious voluntary control. By changing the cadence of your breath, you directly modulate the autonomic tone of your brainstem.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-serif font-bold text-lg text-[#263F35]">
                    How Beginners Can Start
                  </h4>
                  <p className="leading-relaxed">
                    Begin with natural diaphragmatic expansion, gentle alternate-nostril rhythm (Anulom Vilom), and prolonged unforced exhalations. Never strain the lungs or force breath retention.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 relative h-60 sm:h-80 rounded-2xl overflow-hidden bg-[#EDE8DC] border border-[#D6C6A5]">
              <Image
                src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80"
                alt="Morning meditation in nature"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C: PRANAYAMA TIMER FEATURE */}
      <AppCtaSection retreats={ongoingRetreats} />

      {/* SECTION D: JOURNAL / LATEST ARTICLES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
          <div className="space-y-2.5">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#82947A]">
              Editorial Journal
            </span>
            <h2 className="font-serif font-bold text-2xl sm:text-4xl lg:text-5xl text-[#263F35]">
              Essays on Breath, Stillness & Science.
            </h2>
            <p className="text-[#355245] text-sm sm:text-base max-w-xl">
              Reflections on autonomic neuroscience, traditional yogic commentaries, and practical protocols for daily inner quiet.
            </p>
          </div>

          <Link
            href="/journal"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FAF7F2] hover:bg-[#F5F1E9] text-[#263F35] border border-[#D6C6A5] px-6 py-3 rounded-2xl font-medium text-sm transition-colors self-start md:self-auto text-center"
          >
            <span>View All Articles</span>
            <ArrowRight className="w-4 h-4 text-[#82947A]" />
          </Link>
        </div>

        {/* Featured First Article + Grid */}
        <div className="space-y-6 sm:space-y-8">
          {featuredArticles.length > 0 && (
            <ArticleCard article={featuredArticles[0]} featured={true} />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {featuredArticles.slice(1, 3).map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION E: PHILOSOPHY & LINEAGE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FAF7F2] border border-[#D6C6A5] rounded-3xl p-6 sm:p-10 lg:p-16">
          <div className="max-w-3xl mx-auto text-center space-y-5 sm:space-y-6">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#EDE8DC] border border-[#D6C6A5] flex items-center justify-center p-2.5">
              <Image
                src="/images/still-mountain-logo.png"
                alt="Pranayama Times emblem"
                width={32}
                height={32}
              />
            </div>

            <span className="text-xs font-semibold uppercase tracking-widest text-[#82947A] block">
              Pranayama Times &bull; Dedicated Sadhana
            </span>

            <h2 className="font-serif font-bold text-2xl sm:text-4xl lg:text-5xl text-[#263F35] leading-tight">
              Rooted in Tradition. Made for Everyday Life.
            </h2>

            <p className="text-[#355245] text-sm sm:text-lg leading-relaxed">
              Pranayama Times is an independent sanctuary dedicated to traditional yoga sadhana, conscious breathwork, and scientific quietude. This digital platform exists to bring authentic yogic instruments directly into your morning practice, free from commercial noise and digital distraction.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
              <Link
                href="/about"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#263F35] hover:bg-[#1A2D25] text-[#FAF7F2] px-7 py-3.5 rounded-xl font-medium text-sm transition-colors shadow-xs"
              >
                <span>About Pranayama Times</span>
                <ArrowRight className="w-4 h-4 text-[#D6C6A5]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION F: NEWSLETTER / COMMUNITY */}
      <NewsletterSection />
    </div>
  );
}
