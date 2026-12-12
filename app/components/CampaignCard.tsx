"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FiArrowUpRight, FiClock, FiMapPin, FiX } from "react-icons/fi";

export interface CampaignCardCampaign {
  id: number;
  name: string;
  slug: string;
  about: string;
  category: { name: string; slug: string } | null;
  location: string | null;
  target_amount: string;
  total_raised: string;
  currency: string;
  progress_percentage: number;
  banner_url: string | null;
  end_date: string | null;
  organisation: { name: string; slug: string };
}

function formatCurrency(amount: string, currency: string): string {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) {
    return `${currency} ${amount}`;
  }
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toLocaleString("en-NG")}`;
  }
}

export default function CampaignCard({
  campaign,
  tag,
  referenceDate,
}: {
  campaign: CampaignCardCampaign;
  tag: string;
  referenceDate: string | null;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const progress = Math.min(
    100,
    Math.max(0, campaign.progress_percentage || 0),
  );

  const daysLeft =
    campaign.end_date && referenceDate
      ? Math.max(
          0,
          Math.ceil(
            (new Date(campaign.end_date).getTime() -
              new Date(referenceDate).getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : null;

  // Same daysLeft you already had — just phrased for under the title.
  const endsInLabel =
    daysLeft === null
      ? null
      : daysLeft === 0
        ? "Ends today"
        : daysLeft === 1
          ? "Ends in 1 day"
          : `Ends in ${daysLeft} days`;

  useEffect(() => {
    if (!isExpanded) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [isExpanded]);

  const layoutId = `campaign-image-${campaign.id}`;

  return (
    <>
      <article className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-white/70 bg-white shadow-[0_8px_30px_rgba(37,16,79,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(75,33,133,0.18)]">
        {/* IMAGE — tap = enlarge / shrink, NOT a link */}
        <motion.button
          type="button"
          layoutId={layoutId}
          onClick={() => setIsExpanded(true)}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
          className="relative block aspect-4/3 w-full cursor-zoom-in overflow-hidden bg-purple-50 text-left"
          aria-label={`Enlarge ${campaign.name} image`}
        >
          {campaign.banner_url ? (
            <Image
              src={campaign.banner_url}
              alt={campaign.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover transition duration-500 group-hover:scale-[1.06]"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8]">
              <span className="font-[Fredoka] text-4xl font-bold text-white/90">
                T
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-black/0 to-black/10" />

          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#4b2185] shadow-sm backdrop-blur">
            {tag}
          </span>

          {daysLeft !== null && (
            <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
              {daysLeft === 0 ? "Ending today" : `${daysLeft}d left`}
            </span>
          )}
        </motion.button>

        {/* BODY — tap = go to campaign */}
        <Link
          href={`/campaign/${campaign.slug}`}
          className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:p-4 sm:pt-3"
          aria-label={`View ${campaign.name} campaign`}
        >
          {campaign.category && (
            <span className="mb-1.5 w-fit text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#7138a8] sm:text-[11px]">
              {campaign.category.name}
            </span>
          )}

          {/* BOLDER title */}
          <h3 className="line-clamp-2 min-h-10 font-[Bricolage_Grotesque] text-[15px] font-black leading-[1.2] tracking-tight text-gray-950 transition group-hover:text-[#4b2185] sm:min-h-11 sm:text-[17px]">
            {campaign.name}
          </h3>

          {/* Ends in — directly beneath the title */}
          {endsInLabel && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-extrabold text-[#7138a8] sm:text-[13px]">
              <FiClock className="shrink-0" />
              {endsInLabel}
            </p>
          )}

          <p className="mt-1.5 line-clamp-2 hidden text-[12px] font-medium leading-5 text-gray-500 sm:block sm:text-[13px]">
            {campaign.about}
          </p>

          {campaign.location && (
            <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] font-semibold text-gray-500">
              <FiMapPin className="shrink-0 text-[#7138a8]" />
              {campaign.location}
            </p>
          )}

          <div className="mt-3">
            <div className="flex items-end justify-between gap-2">
              <p className="font-[Bricolage_Grotesque] text-[14px] font-black leading-none text-gray-950 sm:text-[16px]">
                {formatCurrency(campaign.total_raised, campaign.currency)}
              </p>
              <p className="text-[11px] font-extrabold text-[#7138a8] sm:text-[12px]">
                {progress.toFixed(0)}%
              </p>
            </div>

            <div
              className="mt-2 h-1.25 overflow-hidden rounded-full bg-purple-100"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${progress.toFixed(0)} percent of target raised`}
            >
              <div
                className="h-full rounded-full bg-linear-to-r from-[#4b2185] to-[#7138a8] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="mt-1.5 truncate text-[10px] font-semibold text-gray-400 sm:text-[11px]">
              of {formatCurrency(campaign.target_amount, campaign.currency)}{" "}
              goal
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-purple-50 pt-2.5">
            <span className="max-w-[70%] truncate text-[11px] font-bold text-gray-700">
              {campaign.organisation.name}
            </span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4b2185] text-white transition group-hover:bg-[#7138a8]">
              <FiArrowUpRight className="text-[14px]" />
            </span>
          </div>
        </Link>
      </article>

      {/* ENLARGED IMAGE — tap anywhere = bounce back */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsExpanded(false)}
            className="fixed inset-0 z-100 flex cursor-zoom-out items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              layoutId={layoutId}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative aspect-4/3 w-full max-w-3xl overflow-hidden rounded-3x1 shadow-2xl"
            >
              {campaign.banner_url ? (
                <Image
                  src={campaign.banner_url}
                  alt={campaign.name}
                  fill
                  sizes="90vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8]">
                  <span className="font-[Fredoka] text-6xl font-bold text-white/90">
                    T
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80"
                aria-label="Close enlarged image"
              >
                <FiX className="text-lg" />
              </button>
            </motion.div>

            <p className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-4 py-2 text-xs font-semibold text-white backdrop-blur">
              Tap anywhere to go back
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
