"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useDisplayMode } from "@/lib/hooks/useDisplayMode";
import { siteConfig } from "@/config/site";

export const Footer: React.FC = () => {
  const pathname = usePathname();
  const { isTimerApp } = useDisplayMode();

  // Suppress marketing footer inside dedicated timer application & /practice
  if (isTimerApp || pathname?.startsWith("/practice")) {
    return null;
  }
  return (
    <footer className="bg-[#1A2D25] text-[#EDE8DC] pt-12 sm:pt-16 pb-10 sm:pb-12 border-t border-[#263F35]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 mb-10 sm:mb-14">
          {/* Column 1: Brand & Positioning (lg:col-span-5) */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-4">
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group inline-block">
              <div className="w-9 h-9 rounded-full bg-[#263F35] border border-[#82947A]/40 flex items-center justify-center p-1.5 shrink-0">
                <Image
                  src="/images/still-mountain-logo.png"
                  alt="Pranayama Times emblem"
                  width={26}
                  height={26}
                  className="object-contain"
                />
              </div>
              <span className="font-serif font-bold text-lg sm:text-xl tracking-wider text-[#FAF7F2] truncate">
                PRANAYAMA TIMES
              </span>
            </Link>

            <p className="text-[#A5B59E] text-sm leading-relaxed max-w-md">
              A dedicated digital publication and timer platform for classical conscious breathing, nervous system regulation, and mindful quietude.
            </p>

            <address className="not-italic text-xs text-[#A5B59E] space-y-1 pt-1">
              <div>
                <span>Email: </span>
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="text-[#D6C6A5] hover:text-[#FAF7F2] underline underline-offset-2 transition-colors"
                >
                  {siteConfig.contact.email}
                </a>
              </div>
              <div>{siteConfig.contact.hours}</div>
            </address>
          </div>

          {/* Column 2: Platform Navigation (lg:col-span-3) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-serif font-bold text-[#FAF7F2] text-sm uppercase tracking-wider">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-[#A5B59E]">
              <li>
                <Link href="/" className="hover:text-[#FAF7F2] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/journal" className="hover:text-[#FAF7F2] transition-colors">
                  Journal & Essays
                </Link>
              </li>
              <li>
                <Link href="/practice" className="hover:text-[#FAF7F2] text-[#D6C6A5] font-medium transition-colors">
                  Pranayama Timer
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: About (lg:col-span-2) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-serif font-bold text-[#FAF7F2] text-sm uppercase tracking-wider">
              About
            </h3>
            <ul className="space-y-2 text-sm text-[#A5B59E]">
              <li>
                <Link href="/about" className="hover:text-[#FAF7F2] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#FAF7F2] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal / Resources (lg:col-span-2) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-serif font-bold text-[#FAF7F2] text-sm uppercase tracking-wider">
              Resources
            </h3>
            <ul className="space-y-2 text-sm text-[#A5B59E]">
              <li>
                <Link href="/privacy" className="hover:text-[#FAF7F2] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#FAF7F2] transition-colors">
                  Terms of Practice
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#FAF7F2] transition-colors">
                  Support & Inquiries
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-[#263F35] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#82947A]">
          <p>
            &copy; {new Date().getFullYear()} Pranayama Times. All rights reserved.
          </p>
          <p className="text-center sm:text-right text-[#82947A]/80">
            Educational publication & guided practice instrument. Not medical advice.
          </p>
        </div>
      </div>
    </footer>
  );
};
