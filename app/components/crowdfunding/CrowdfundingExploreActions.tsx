"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiDownload,
  FiInfo,
  FiMail,
  FiShare2,
  FiX,
} from "react-icons/fi";

const API_BASE_URL = "https://api.tippified.com";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface DonationHistoryResponse {
  message?: string;
  detail?: string;
  email?: string[];
  months?: string[];
  non_field_errors?: string[];
}

function getLagosDate() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date());

  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);

  return { year, month };
}

export default function CrowdfundingExploreActions() {
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");

  const [email, setEmail] = useState("");
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);
  const [historySubmitting, setHistorySubmitting] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historySuccess, setHistorySuccess] = useState(false);

  const { year, month: currentMonth } = getLagosDate();

  const availableMonths = MONTHS.slice(0, currentMonth).map(
    (_, index) => index + 1,
  );

  const openHistoryModal = () => {
    setEmail("");
    setSelectedMonths([]);
    setHistoryError("");
    setHistorySuccess(false);
    setHistoryModalOpen(true);
  };

  const closeHistoryModal = () => {
    if (historySubmitting) return;
    setHistoryModalOpen(false);
  };

  const toggleMonth = (monthNumber: number) => {
    if (monthNumber > currentMonth) return;

    setSelectedMonths((previous) =>
      previous.includes(monthNumber)
        ? previous.filter((item) => item !== monthNumber)
        : [...previous, monthNumber].sort((a, b) => a - b),
    );

    setHistoryError("");
  };

  const selectAllMonths = () => {
    setSelectedMonths([...availableMonths]);
    setHistoryError("");
  };

  const clearMonths = () => {
    setSelectedMonths([]);
    setHistoryError("");
  };

  const handleHistorySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHistoryError("");

    if (selectedMonths.length === 0) {
      setHistoryError("Please select at least one month.");
      return;
    }

    setHistorySubmitting(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/donation-history/request/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            months: selectedMonths,
          }),
        },
      );

      const data = (await response
        .json()
        .catch(() => null)) as DonationHistoryResponse | null;

      if (!response.ok) {
        const validationMessage =
          data?.email?.[0] ||
          data?.months?.[0] ||
          data?.non_field_errors?.[0] ||
          data?.detail ||
          data?.message;

        if (response.status === 429) {
          throw new Error(
            "You've made several requests recently. Please try again later.",
          );
        }

        throw new Error(
          validationMessage ||
            "We couldn't process your request. Please try again.",
        );
      }

      setHistorySuccess(true);
    } catch (error) {
      setHistoryError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setHistorySubmitting(false);
    }
  };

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
      {/* Sticky action navigation */}
      <div className="sticky top-0 z-40 -mx-4 mt-5 border-y border-purple-100/80 bg-[#faf9fc]/95 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex items-center gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={openHistoryModal}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#4b2185] px-4 py-2.5 text-[12px] font-bold text-white shadow-[0_5px_16px_rgba(75,33,133,0.20)] transition hover:bg-[#381766] active:scale-[0.97] sm:text-[13px]"
          >
            <FiDownload size={15} />
            Get your contribution history
          </button>

          <Link
            href="/components/crowdfunding/organisations"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-purple-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#4b2185] transition hover:border-purple-400 hover:bg-purple-50 active:scale-[0.97] sm:text-[13px]"
          >
            <FiBriefcase size={15} />
            See organisations
            <FiArrowUpRight size={13} className="opacity-50" />
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-purple-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#4b2185] transition hover:border-purple-400 hover:bg-purple-50 active:scale-[0.97] sm:text-[13px]"
          >
            <FiShare2 size={15} />
            {shareFeedback || "Share"}
          </button>

          <Link
            href="/crowdfunding/about"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-zinc-700 transition hover:border-purple-300 hover:bg-purple-50 hover:text-[#4b2185] sm:text-[13px]"
          >
            <FiInfo size={15} />
            About us
            <FiArrowUpRight size={13} className="opacity-50" />
          </Link>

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

      {/* Contribution history modal */}
      <AnimatePresence>
        {historyModalOpen && (
          <motion.div
            className="fixed inset-0 z-100 flex items-center justify-center bg-[#171022]/65 p-3 backdrop-blur-sm sm:p-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeHistoryModal}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="history-modal-title"
              className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-purple-100 bg-white shadow-2xl"
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="relative overflow-hidden bg-linear-to-br from-[#5426a8] via-[#482087] to-[#30145f] px-6 pb-7 pt-7 sm:px-8">
                <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full border border-white/10" />
                <div className="absolute -right-5 -top-8 h-28 w-28 rounded-full border border-white/10" />

                <button
                  type="button"
                  onClick={closeHistoryModal}
                  disabled={historySubmitting}
                  aria-label="Close modal"
                  className="absolute right-5 top-5 z-10 rounded-full border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20 disabled:opacity-50"
                >
                  <FiX size={17} />
                </button>

                <div className="relative">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-lg">
                    <FiDownload size={22} />
                  </div>

                  <p className="text-[11px] font-bold uppercase tracking-[2px] text-purple-200">
                    Tippified Crowdfunding
                  </p>

                  <h2
                    id="history-modal-title"
                    className="mt-2 font-[Bricolage_Grotesque] text-2xl font-bold tracking-tight text-white sm:text-[27px]"
                  >
                    Your contribution history
                  </h2>

                  <p className="mt-2 max-w-sm text-[13px] leading-6 text-purple-100/85">
                    Every contribution tells a story. Get a detailed record of
                    your support delivered straight to your inbox.
                  </p>
                </div>
              </div>

              <div className="px-5 py-6 sm:px-8 sm:py-7">
                <AnimatePresence mode="wait">
                  {historySuccess ? (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="py-7 text-center"
                    >
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 text-[#5426a8]">
                        <FiCheckCircle size={32} />
                      </div>

                      <h3 className="mt-5 font-[Bricolage_Grotesque] text-xl font-bold text-zinc-900">
                        Request received!
                      </h3>

                      <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-zinc-500">
                        Your contribution history request has been processed.
                        Please check your inbox at{" "}
                        <strong className="break-all text-zinc-800">
                          {email}
                        </strong>{" "}
                        for your report.
                      </p>

                      <button
                        type="button"
                        onClick={() => setHistoryModalOpen(false)}
                        className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4b2185] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-900/15 transition hover:bg-[#381766]"
                      >
                        Done
                        <FiArrowRight size={16} />
                      </button>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="form"
                      onSubmit={handleHistorySubmit}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="space-y-6"
                    >
                      {/* Email */}
                      <div>
                        <label
                          htmlFor="donation-history-email"
                          className="mb-2 block text-[13px] font-bold text-zinc-800"
                        >
                          Contributor email address
                        </label>

                        <div className="relative">
                          <FiMail
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
                          />

                          <input
                            id="donation-history-email"
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="Enter the email used when contributing"
                            value={email}
                            onChange={(event) => {
                              setEmail(event.target.value);
                              setHistoryError("");
                            }}
                            className="w-full rounded-xl border border-zinc-200 bg-[#faf9fc] py-3.5 pl-11 pr-4 text-base text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-purple-100"
                          />
                        </div>

                        <p className="mt-2 text-[11px] leading-5 text-zinc-400">
                          Use the email address you entered when making your
                          contributions.
                        </p>
                      </div>

                      {/* Year and month selection */}
                      <div>
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-[13px] font-bold text-zinc-800">
                              Select reporting months
                            </p>
                            <p className="mt-1 text-[11px] text-zinc-400">
                              Your selected months for {year}
                            </p>
                          </div>

                          <div className="flex h-9 items-center gap-2 rounded-lg bg-purple-50 px-3 text-[#5426a8]">
                            <FiCalendar size={14} />
                            <span className="text-sm font-bold">{year}</span>
                          </div>
                        </div>

                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-[11px] text-zinc-400">
                            {selectedMonths.length} of {availableMonths.length}{" "}
                            available months selected
                          </span>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={selectAllMonths}
                              className="text-[11px] font-bold text-[#5426a8] transition hover:text-purple-900"
                            >
                              Select all
                            </button>

                            <button
                              type="button"
                              onClick={clearMonths}
                              className="text-[11px] font-semibold text-zinc-400 transition hover:text-zinc-700"
                            >
                              Clear
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {MONTHS.map((monthName, index) => {
                            const monthNumber = index + 1;
                            const isFuture = monthNumber > currentMonth;
                            const isSelected =
                              selectedMonths.includes(monthNumber);

                            return (
                              <button
                                key={monthName}
                                type="button"
                                disabled={isFuture}
                                onClick={() => toggleMonth(monthNumber)}
                                aria-pressed={isSelected}
                                className={`relative flex min-h-13.75 items-center justify-center rounded-xl border px-2 py-3 text-[12px] font-semibold transition ${
                                  isFuture
                                    ? "cursor-not-allowed border-zinc-100 bg-zinc-50 text-zinc-300"
                                    : isSelected
                                      ? "border-[#5426a8] bg-purple-50 text-[#5426a8] shadow-[0_3px_12px_rgba(84,38,168,0.10)]"
                                      : "border-zinc-200 bg-white text-zinc-600 hover:border-purple-300 hover:bg-purple-50/50"
                                }`}
                              >
                                {monthName.slice(0, 3)}

                                {isSelected && (
                                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#5426a8]" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <p className="mt-3 text-[11px] leading-5 text-zinc-400">
                          Future months are unavailable. You can select one
                          month, several months, or all available months.
                        </p>
                      </div>

                      {/* Error */}
                      <AnimatePresence>
                        {historyError && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div
                              role="alert"
                              className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[12px] leading-5 text-red-700"
                            >
                              {historyError}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Submit */}
                      <button
                        type="submit"
                        disabled={historySubmitting}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4b2185] px-5 py-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(75,33,133,0.20)] transition hover:bg-[#381766] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {historySubmitting ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            Preparing your request...
                          </>
                        ) : (
                          <>
                            Get my contribution history
                            <FiArrowRight size={17} />
                          </>
                        )}
                      </button>

                      <p className="text-center text-[10px] leading-5 text-zinc-400">
                        Your report will be sent to the email address provided.
                        Only successful contributions are included.
                      </p>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
