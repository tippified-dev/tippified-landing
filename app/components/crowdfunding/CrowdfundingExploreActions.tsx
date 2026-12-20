"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import {
  FiArrowUpRight,
  FiDownload,
  FiInfo,
  FiMail,
  FiShare2,
  FiX,
} from "react-icons/fi";

export default function CrowdfundingExploreActions() {
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");

  const handleShare = async () => {
    const shareData = {
      title: "Tippified Crowdfunding",
      text: "Discover causes and support meaningful fundraising campaigns on Tippified.",
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }

      await navigator.clipboard.writeText(shareData.url);
      setShareFeedback("Link copied");

      window.setTimeout(() => setShareFeedback(""), 2500);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      try {
        await navigator.clipboard.writeText(shareData.url);
        setShareFeedback("Link copied");

        window.setTimeout(() => setShareFeedback(""), 2500);
      } catch {
        window.prompt("Copy this link to share:", shareData.url);
      }
    }
  };

  return (
    <>
      <div className="sticky top-0 z-40 -mx-4 mt-5 border-y border-purple-100/80 bg-[#faf9fc]/95 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex items-center gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Contribution history */}
          <button
            type="button"
            onClick={() => setHistoryModalOpen(true)}
            className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-[#4b2185] px-4 py-2.5 text-[12px] font-bold text-white shadow-[0_5px_16px_rgba(75,33,133,0.20)] transition hover:bg-[#381766] active:scale-[0.97] sm:text-[13px]"
          >
            <FiDownload size={15} />
            Get your contribution history
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-purple-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#4b2185] transition hover:border-purple-400 hover:bg-purple-50 active:scale-[0.97] sm:text-[13px]"
          >
            <FiShare2 size={15} />
            {shareFeedback || "Share"}
          </button>

          {/* About us */}
          <Link
            href="/crowdfunding/about"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-zinc-700 transition hover:border-purple-300 hover:bg-purple-50 hover:text-[#4b2185] sm:text-[13px]"
          >
            <FiInfo size={15} />
            About us
            <FiArrowUpRight size={13} className="opacity-50" />
          </Link>

          {/* Contact us */}
          <Link
            href="/crowdfunding/contact"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-zinc-700 transition hover:border-purple-300 hover:bg-purple-50 hover:text-[#4b2185] sm:text-[13px]"
          >
            <FiMail size={15} />
            Contact us
            <FiArrowUpRight size={13} className="opacity-50" />
          </Link>
        </div>
      </div>

      {/* Temporary modal shell — contribution history form comes next */}
      <AnimatePresence>
        {historyModalOpen && (
          <motion.div
            className="fixed inset-0 z-100 flex items-center justify-center bg-[#171022]/60 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHistoryModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="history-modal-title"
              className="relative w-full max-w-md overflow-hidden rounded-3xl border border-purple-100 bg-white p-7 shadow-2xl"
              initial={{ opacity: 0, y: 25, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                aria-label="Close modal"
                className="absolute right-5 top-5 rounded-full bg-zinc-100 p-2 text-zinc-500 transition hover:bg-purple-100 hover:text-purple-800"
              >
                <FiX size={17} />
              </button>

              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-[#4b2185]">
                <FiDownload size={22} />
              </div>

              <h2
                id="history-modal-title"
                className="font-[Bricolage_Grotesque] text-xl font-bold text-zinc-900"
              >
                Your contribution history
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                We are preparing your contribution history request. You will be
                able to enter your contributor email and select the months you
                want included in your report.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
