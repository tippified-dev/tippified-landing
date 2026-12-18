"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

interface ExploreHeroCarouselProps {
  currentDate: string;
  cancerCampaignUrl?: string;
  mentalHealthCampaignUrl?: string;
}

const slideVariants = {
  enter: {
    x: "100%",
  },
  center: {
    x: 0,
  },
  exit: {
    x: "-100%",
  },
};

const transition = {
  duration: 0.8,
  ease: [0.22, 1, 0.36, 1] as const,
};

export default function ExploreHeroCarousel({
  currentDate,
  cancerCampaignUrl = "https://www.tippified.com/campaign/help-save-nini",
  mentalHealthCampaignUrl = "https://www.tippified.com/campaign/help-save-nini",
}: ExploreHeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % 3);
    }, 6000);

    return () => window.clearInterval(interval);
  }, []);

  const slides = [
    {
      id: "discover",
      content: (
        <div className="relative h-full bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8] px-5 py-8 text-white sm:px-10 sm:py-14">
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
      ),
    },
    {
      id: "cancer",
      content: (
        <Link
          href={cancerCampaignUrl}
          aria-label="Support cancer awareness and fundraising"
          className="relative block h-full w-full"
        >
          <Image
            src="/images/crowdfunding/cancer-support.jpeg"
            alt="Cancer awareness and support funds"
            fill
            priority
            sizes="100vw"
            className="object-contain bg-[#25104f]"
          />
        </Link>
      ),
    },
    {
      id: "mental-health",
      content: (
        <Link
          href={mentalHealthCampaignUrl}
          aria-label="Support mental health awareness and fundraising"
          className="relative block h-full w-full"
        >
          <Image
            src="/images/crowdfunding/mental-health.jpeg"
            alt="Mental health awareness and support"
            fill
            priority
            sizes="100vw"
            className="object-contain bg-[#25104f]"
          />
        </Link>
      ),
    },
  ];

  return (
    <section
      className="relative h-90 overflow-hidden rounded-3xl sm:h-100"
      aria-label="Discover causes and featured campaigns"
    >
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={slides[activeIndex].id}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={transition}
          className="absolute inset-0 h-full w-full"
        >
          {slides[activeIndex].content}
        </motion.div>
      </AnimatePresence>

      {/* SLIDE INDICATORS */}
      <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center gap-2">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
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
