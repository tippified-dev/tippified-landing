"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

interface ExploreHeroCarouselProps {
  currentDate: string;
  cancerCampaignUrl?: string;
  mentalHealthCampaignUrl?: string;
}

export default function ExploreHeroCarousel({
  currentDate,
  cancerCampaignUrl = "/crowdfunding",
  mentalHealthCampaignUrl = "/crowdfunding",
}: ExploreHeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % 3);
    }, 6000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <section
      className="relative h-90 overflow-hidden rounded-3xl sm:h-100"
      aria-label="Discover causes and featured campaigns"
    >
      {/* ORIGINAL DISCOVER HEADER */}
      <div
        className={`absolute inset-0 bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8] px-5 py-8 text-white transition-opacity duration-1000 sm:px-10 sm:py-14 ${
          activeIndex === 0
            ? "z-10 opacity-100"
            : "pointer-events-none z-0 opacity-0"
        }`}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-purple-300/20 blur-3xl" />

        <div className="relative max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-purple-200 sm:text-sm">
            Tippified Crowdfunding
          </p>

          <h1 className="mt-3 font-[Bricolage_Grotesque] text-[28px] font-bold leading-[1.1] tracking-tight sm:mt-4 sm:text-5xl">
            Discover causes.
            <br />
            Support meaningful change.
          </h1>

          <p className="mt-4 max-w-2xl text-[13px] leading-6 text-purple-100 sm:text-base sm:leading-7">
            Explore fundraising campaigns from individuals and organisations
            working to make a difference. Find a cause that matters to you and
            become part of its story.
          </p>

          <div className="mt-6 border-t border-white/20 pt-4 sm:mt-8 sm:pt-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-purple-200 sm:text-xs">
              Today on Tippified
            </p>
            <p className="mt-1.5 font-[Bricolage_Grotesque] text-lg font-bold sm:text-2xl">
              {currentDate}
            </p>
          </div>
        </div>
      </div>

      {/* CANCER SUPPORT BANNER */}
      <Link
        href={cancerCampaignUrl}
        aria-label="Support cancer awareness and fundraising"
        tabIndex={activeIndex === 1 ? 0 : -1}
        className={`absolute inset-0 transition-opacity duration-1000 ${
          activeIndex === 1
            ? "z-10 opacity-100"
            : "pointer-events-none z-0 opacity-0"
        }`}
      >
        <Image
          src="/images/crowdfunding/cancer-support.jpeg"
          alt="Cancer awareness and support funds"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </Link>

      {/* MENTAL HEALTH BANNER */}
      <Link
        href={mentalHealthCampaignUrl}
        aria-label="Support mental health awareness and fundraising"
        tabIndex={activeIndex === 2 ? 0 : -1}
        className={`absolute inset-0 transition-opacity duration-1000 ${
          activeIndex === 2
            ? "z-10 opacity-100"
            : "pointer-events-none z-0 opacity-0"
        }`}
      >
        <Image
          src="/images/crowdfunding/Mental-health.jpeg"
          alt="Mental health awareness and support"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </Link>

      {/* SLIDE INDICATORS */}
      <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center gap-2">
        {[0, 1, 2].map((index) => (
          <button
            key={index}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={`Show slide ${index + 1}`}
            aria-current={activeIndex === index ? "true" : undefined}
            className={`h-2 rounded-full transition-all duration-300 ${
              activeIndex === index
                ? "w-7 bg-white"
                : "w-2 bg-white/50 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
