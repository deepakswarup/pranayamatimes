"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Volume2,
  Sparkles,
  Wind,
  Bell,
  Mountain,
  MapPin,
  Calendar,
  Play,
  Pause,
} from "lucide-react";
import { useAppUrl } from "@/lib/hooks/useAppUrl";
import { useInstallPrompt } from "@/components/pwa/InstallContext";
import { SET_35_PHASES } from "@/data/routines";
import { RETREATS } from "@/data/retreats";
import { filterOngoingRetreats } from "@/lib/retreats/dateFilter";
import { Retreat } from "@/types";

interface AppCtaSectionProps {
  retreats?: Retreat[];
}

export function AppCtaSection({ retreats }: AppCtaSectionProps) {
  const appUrl = useAppUrl();
  const { triggerAppCta } = useInstallPrompt();

  // Pranayama countdown preview state
  const [isPlayingPranayama, setIsPlayingPranayama] = useState(false);
  const [pranayamaSeconds, setPranayamaSeconds] = useState(180);

  // Yog Nidra countdown preview state
  const [isPlayingNidra, setIsPlayingNidra] = useState(false);
  const [nidraSeconds, setNidraSeconds] = useState(1200);

  useEffect(() => {
    if (!isPlayingPranayama) return;
    const timer = setInterval(() => {
      setPranayamaSeconds((prev) => (prev <= 1 ? 180 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlayingPranayama]);

  useEffect(() => {
    if (!isPlayingNidra) return;
    const timer = setInterval(() => {
      setNidraSeconds((prev) => (prev <= 1 ? 1200 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlayingNidra]);

  const formatDisplayTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handlePranayamaClick = (e: React.MouseEvent) => {
    // If user clicked the play/pause toggle button, do not navigate
    if ((e.target as HTMLElement).closest(".control-toggle-btn")) {
      e.preventDefault();
      return;
    }
    triggerAppCta();
  };

  const handleNidraClick = (e: React.MouseEvent) => {
    // If user clicked the play/pause toggle button, do not navigate
    if ((e.target as HTMLElement).closest(".control-toggle-btn")) {
      e.preventDefault();
      return;
    }
    triggerAppCta();
  };

  const sourceRetreats = retreats && retreats.length > 0 ? retreats : RETREATS;
  const activeRetreats = filterOngoingRetreats(sourceRetreats).slice(0, 2);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* 3 Smaller Tiles Grid (Each tile treated as a whole button) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 items-stretch">
        {/* TILE 1: Practice Pranayam */}
          <a
            href={`${appUrl}?view=pranayama`}
            onClick={handlePranayamaClick}
            className="group relative w-full rounded-3xl bg-[#EDE8DC] border border-[#D6C6A5] hover:border-[#82947A] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263F35] text-left cursor-pointer"
          >
            <div className="space-y-3 sm:space-y-4">
              {/* Device Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-[#D6C6A5]/60 text-xs text-[#82947A]">
                <div className="flex items-center gap-2">
                  <Image
                    src="/images/still-mountain-logo.png"
                    alt="Pranayama Times mark"
                    width={20}
                    height={20}
                    className="object-contain"
                  />
                  <span className="font-serif font-bold text-[#263F35]">Pranayama Times</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#D6C6A5] text-[10px] font-semibold text-[#263F35]">
                  PWA Ready
                </span>
              </div>

              {/* Inner Card */}
              <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#D6C6A5] text-center space-y-3 group-hover:border-[#82947A]/60 transition-colors shadow-2xs">
                {/* Header Status */}
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[#82947A] font-medium uppercase tracking-wider">
                    {SET_35_PHASES.length} Classical Phases
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#F5DFD5] text-[#B97755] border border-[#ECC3B3]">
                    <Wind className="w-3 h-3 text-[#B97755]" />
                    <span>Active Rhythm</span>
                  </span>
                </div>

                {/* Title & Description */}
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#1A2D25] leading-snug group-hover:text-[#263F35] transition-colors">
                    Practice Pranayam
                  </h3>
                  <p className="text-xs text-[#355245] leading-relaxed line-clamp-2 min-h-[32px] px-1">
                    Vedic sequences including Kapalbhati, Anulom Vilom, and deep kumbhaka retentions.
                  </p>
                </div>

                {/* Breathing Dial Visualizer */}
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 mx-auto flex items-center justify-center my-1 select-none">
                  <div
                    className={`absolute inset-0 rounded-full transition-all duration-700 ${isPlayingPranayama
                        ? "bg-[#82947A]/15 scale-105 animate-pulse"
                        : "bg-[#82947A]/10 scale-100"
                      }`}
                  ></div>
                  <div className="absolute inset-1 rounded-full border border-[#82947A]/40 bg-[#EDE8DC]/50"></div>
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#263F35] flex flex-col items-center justify-center shadow-md p-1.5 text-[#FAF7F2]">
                    <span className="text-[8px] font-sans font-bold text-[#D6C6A5] tracking-widest uppercase block mb-0.5">
                      TECHNIQUE
                    </span>
                    <span className="font-serif font-bold text-xl sm:text-2xl tracking-tight text-[#FAF7F2]">
                      {formatDisplayTime(pranayamaSeconds)}
                    </span>
                    <span className="text-[7.5px] font-sans text-[#A5B59E] block mt-0.5">
                      35m Classical Set
                    </span>
                  </div>

                  {/* Embedded interactive play preview button */}
                  <button
                    onClick={() => setIsPlayingPranayama(!isPlayingPranayama)}
                    aria-label={isPlayingPranayama ? "Pause preview" : "Play preview"}
                    title={isPlayingPranayama ? "Pause preview" : "Play preview"}
                    className="control-toggle-btn absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#B97755] hover:bg-[#985E40] text-white flex items-center justify-center shadow-sm transition-transform active:scale-90 z-20"
                  >
                    {isPlayingPranayama ? (
                      <Pause className="w-3.5 h-3.5 fill-current stroke-none" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current stroke-none ml-0.5" />
                    )}
                  </button>
                </div>

                {/* Audio Specs */}
                <div className="pt-2 border-t border-[#D6C6A5]/50 flex items-center justify-center gap-2 text-[10px] sm:text-[11px] text-[#82947A]">
                  <div className="flex items-center gap-1">
                    <Bell className="w-3 h-3 text-[#B97755]" />
                    <span>Bell 1 — Clear Temple Chime</span>
                  </div>
                  <span>&bull;</span>
                  <div className="flex items-center gap-1">
                    <Volume2 className="w-3 h-3 text-[#82947A]" />
                    <span>Audio-led</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Whole-Button Action */}
            <div className="pt-3 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#263F35] group-hover:text-[#1A2D25] group-hover:underline transition-all">
                <span>Start Pranayama Practice</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#B97755] transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </a>

          {/* TILE 2: Yog Nidra */}
          <a
            href={`${appUrl}?view=yoga-nidra`}
            onClick={handleNidraClick}
            className="group relative w-full rounded-3xl bg-[#EDE8DC] border border-[#D6C6A5] hover:border-[#82947A] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263F35] text-left cursor-pointer"
          >
            <div className="space-y-3 sm:space-y-4">
              {/* Device Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-[#D6C6A5]/60 text-xs text-[#82947A]">
                <div className="flex items-center gap-2">
                  <Image
                    src="/images/still-mountain-logo.png"
                    alt="Pranayama Times mark"
                    width={20}
                    height={20}
                    className="object-contain"
                  />
                  <span className="font-serif font-bold text-[#263F35]">Pranayama Times</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#D6C6A5] text-[10px] font-semibold text-[#263F35]">
                  Offline Audio
                </span>
              </div>

              {/* Inner Card */}
              <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#D6C6A5] text-center space-y-3 group-hover:border-[#82947A]/60 transition-colors shadow-2xs">
                {/* Header Status */}
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[#82947A] font-medium uppercase tracking-wider">
                    4 Audio Immersions
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#E2E8DF] text-[#263F35] border border-[#C5D3C2]">
                    <Sparkles className="w-3 h-3 text-[#82947A]" />
                    <span>Conscious Sleep</span>
                  </span>
                </div>

                {/* Title & Description */}
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#1A2D25] leading-snug group-hover:text-[#263F35] transition-colors">
                    Yog Nidra
                  </h3>
                  <p className="text-xs text-[#355245] leading-relaxed line-clamp-2 min-h-[32px] px-1">
                    Systematic somatic relaxation tracks for cellular rest, nervous system reset, and deep sleep.
                  </p>
                </div>

                {/* Somatic Wave Dial Visualizer */}
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 mx-auto flex items-center justify-center my-1 select-none">
                  <div
                    className={`absolute inset-0 rounded-full transition-all duration-700 ${isPlayingNidra
                        ? "bg-[#355245]/20 scale-105 animate-pulse"
                        : "bg-[#355245]/10 scale-100"
                      }`}
                  ></div>
                  <div className="absolute inset-1 rounded-full border border-[#82947A]/40 bg-[#EDE8DC]/50"></div>
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#1A2D25] flex flex-col items-center justify-center shadow-md p-1.5 text-[#FAF7F2]">
                    <span className="text-[8px] font-sans font-bold text-[#D6C6A5] tracking-widest uppercase block mb-0.5">
                      RESTORE
                    </span>
                    <span className="font-serif font-bold text-xl sm:text-2xl tracking-tight text-[#FAF7F2]">
                      {formatDisplayTime(nidraSeconds)}
                    </span>
                    <span className="text-[7.5px] font-sans text-[#A5B59E] block mt-0.5">
                      20m to 30m Tracks
                    </span>
                  </div>

                  {/* Embedded interactive play preview button */}
                  <button
                    onClick={() => setIsPlayingNidra(!isPlayingNidra)}
                    aria-label={isPlayingNidra ? "Pause preview" : "Play preview"}
                    title={isPlayingNidra ? "Pause preview" : "Play preview"}
                    className="control-toggle-btn absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#82947A] hover:bg-[#687a61] text-white flex items-center justify-center shadow-sm transition-transform active:scale-90 z-20"
                  >
                    {isPlayingNidra ? (
                      <Pause className="w-3.5 h-3.5 fill-current stroke-none" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current stroke-none ml-0.5" />
                    )}
                  </button>
                </div>

                {/* Audio Specs */}
                <div className="pt-2 border-t border-[#D6C6A5]/50 flex items-center justify-center gap-2 text-[10px] sm:text-[11px] text-[#82947A]">
                  <div className="flex items-center gap-1">
                    <Volume2 className="w-3 h-3 text-[#82947A]" />
                    <span>4 Guided Tracks</span>
                  </div>
                  <span>&bull;</span>
                  <span>Offline Background Ready</span>
                </div>
              </div>
            </div>

            {/* Bottom Whole-Button Action */}
            <div className="pt-3 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#263F35] group-hover:text-[#1A2D25] group-hover:underline transition-all">
                <span>Start Yog Nidra Session</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#82947A] transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </a>

          {/* TILE 3: Ongoing Retreats at Still mountain */}
          <Link
            href="/retreats"
            className="group relative w-full rounded-3xl bg-[#EDE8DC] border border-[#D6C6A5] hover:border-[#82947A] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-[#263F35] text-left cursor-pointer md:col-span-2 lg:col-span-1"
          >
            <div className="space-y-3 sm:space-y-4">
              {/* Device Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-[#D6C6A5]/60 text-xs text-[#82947A]">
                <div className="flex items-center gap-2">
                  <Image
                    src="/images/still-mountain-logo.png"
                    alt="Still Mountain mark"
                    width={20}
                    height={20}
                    className="object-contain"
                  />
                  <span className="font-serif font-bold text-[#263F35]">Still Mountain</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#D6C6A5] text-[10px] font-semibold text-[#263F35]">
                  smwr.org Live
                </span>
              </div>

              {/* Inner Card */}
              <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#D6C6A5] text-center space-y-3 group-hover:border-[#82947A]/60 transition-colors shadow-2xs">
                {/* Header Status */}
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[#82947A] font-medium uppercase tracking-wider">
                    {activeRetreats.length} Ongoing &amp; Upcoming
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#EDE8DC] text-[#263F35] border border-[#D6C6A5]">
                    <Mountain className="w-3 h-3 text-[#82947A]" />
                    <span>Noble Silence</span>
                  </span>
                </div>

                {/* Title & Description */}
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#1A2D25] leading-snug group-hover:text-[#263F35] transition-colors">
                    Ongoing Retreats at Still Mountain
                  </h3>
                  <p className="text-xs text-[#355245] leading-relaxed line-clamp-2 min-h-[32px] px-1">
                    Live residential breathwork, silence, and restorative immersions from smwr.org.
                  </p>
                </div>

                {/* Available Retreats Schedule Chips */}
                <div className="space-y-2 pt-1 pb-0.5 text-left">
                  {activeRetreats.map((retreat) => (
                    <div
                      key={retreat.id}
                      className="p-2 sm:p-2.5 rounded-xl bg-[#EDE8DC]/70 border border-[#D6C6A5]/80 space-y-0.5 hover:bg-[#EDE8DC] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-serif font-bold text-xs text-[#263F35] truncate">
                          {retreat.title}
                        </span>
                        <span className="text-[10px] font-semibold text-[#82947A] uppercase tracking-wider shrink-0">
                          {retreat.duration}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#355245]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-2.5 h-2.5 text-[#82947A]" />
                          <span>{retreat.dates}</span>
                        </span>
                        <span className="text-[#B97755] font-semibold">
                          {retreat.spotsRemaining} spots left
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Location Specs */}
                <div className="pt-2 border-t border-[#D6C6A5]/50 flex items-center justify-center gap-2 text-[10px] sm:text-[11px] text-[#82947A]">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#82947A]" />
                    <span>{activeRetreats[0]?.location || "California Hot Springs, CA"}</span>
                  </div>
                  <span>&bull;</span>
                  <span>Sattvic Meals &amp; Silence</span>
                </div>
              </div>
            </div>

            {/* Bottom Whole-Button Action */}
            <div className="pt-3 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#263F35] group-hover:text-[#1A2D25] group-hover:underline transition-all">
                <span>View Still Mountain Retreats</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#263F35] transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>
    );
  }
