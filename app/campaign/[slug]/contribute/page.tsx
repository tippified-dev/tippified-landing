"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiImage,
  FiLock,
  FiShield,
  FiTrendingUp,
  FiUsers,
  FiZap,
} from "react-icons/fi";

const API_BASE_URL = "https://api.tippified.com";

interface CampaignResponse {
  success: boolean;
  campaign: {
    id: number;
    name: string;
    slug: string;
    status: string;
    target_amount: string;
    total_raised: string;
    currency: string;
    banner_url: string | null;
    organisation: {
      name: string | null;
    };
  };
  fundraising: {
    target_amount: string;
    total_raised: string;
    currency: string;
    progress_percentage: string;
    contributor_count: number;
  };
  subscription_active: boolean;
  can_receive_contributions: boolean;
  message?: string;
}

interface CheckoutResponse {
  authorization_url?: string;
  access_code?: string;
  reference?: string;
  contribution_reference?: string;
  currency?: string;
  amount?: string;
  server_time?: string;
  detail?: string;
  message?: string;
}

function formatCurrency(amount: string | number, currency: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${currency} 0`;
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-NG")}`;
  }
}

function formatToday(): string {
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function useAnimatedNumber(target: number): number {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current;
    if (from === target) return;
    let raf = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (target - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return display;
}

const QUICK_AMOUNTS = [1000, 5000, 10000, 25000, 50000, 100000];

export default function CampaignContributionPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  // Change this one line if your live page lives elsewhere
  const liveHref = `/campaign/${encodeURIComponent(slug)}`;

  const [campaign, setCampaign] = useState<CampaignResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [amount, setAmount] = useState("");
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [hasAgreed, setHasAgreed] = useState(true);
  const targetRaised = campaign ? Number(campaign.fundraising.total_raised) : 0;
  const animatedRaised = useAnimatedNumber(targetRaised);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCampaign() {
      try {
        setLoading(true);
        setPageError("");

        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        const data = (await response.json()) as CampaignResponse & {
          detail?: string;
        };

        if (!response.ok || !data.success) {
          throw new Error(data.detail || "Unable to load this campaign.");
        }

        setCampaign(data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setPageError(
          error instanceof Error
            ? error.message
            : "Something went wrong while loading the campaign.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (slug) {
      fetchCampaign();
    }

    return () => controller.abort();
  }, [slug]);

  const current = campaign?.campaign;
  const fundraising = campaign?.fundraising;

  const canContribute =
    campaign?.can_receive_contributions === true &&
    current?.status === "active";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!hasAgreed) {
      setFormError("Please agree to the contribution terms before proceeding.");
      return;
    }

    if (!canContribute) {
      setFormError("This campaign is currently not accepting contributions.");
      return;
    }

    const cleanAmount = amount.trim();
    const cleanName = donorName.trim();
    const cleanEmail = donorEmail.trim();
    const cleanMessage = message.trim();

    if (!cleanAmount || !/^\d+(\.\d{1,2})?$/.test(cleanAmount)) {
      setFormError(
        "Enter a valid amount with no more than two decimal places.",
      );
      return;
    }

    if (!Number.isFinite(Number(cleanAmount)) || Number(cleanAmount) <= 0) {
      setFormError("Your contribution amount must be greater than zero.");
      return;
    }

    if (!cleanName) {
      setFormError("Please enter your name.");
      return;
    }

    if (!cleanEmail) {
      setFormError("Please enter your email address.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/contribute/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: cleanAmount,
            donor_name: cleanName,
            donor_email: cleanEmail,
            message: cleanMessage,
            is_anonymous: isAnonymous,
          }),
        },
      );

      const data = (await response.json()) as CheckoutResponse;

      if (!response.ok) {
        throw new Error(
          data.detail ||
            data.message ||
            "We couldn't initialize your contribution. Please try again.",
        );
      }

      if (!data.authorization_url) {
        throw new Error(
          "Payment initialization was unsuccessful. Please try again.",
        );
      }

      window.location.assign(data.authorization_url);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="w-full max-w-sm rounded-[28px] bg-white p-8 text-center shadow-sm ring-1 ring-purple-100">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-100 border-t-purple-700" />
          <p className="mt-4 text-base font-semibold text-purple-700">
            Loading campaign...
          </p>
        </div>
      </main>
    );
  }

  if (pageError || !campaign || !current || !fundraising) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-sm ring-1 ring-purple-100">
          <h1 className="font-['Bricolage_Grotesque'] text-2xl font-bold text-[#190D2E]">
            Campaign unavailable
          </h1>
          <p className="mt-3 text-base leading-7 text-gray-500">
            {pageError || "We couldn't find this campaign."}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={liveHref}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-base font-bold text-purple-700 ring-1 ring-purple-200 hover:bg-purple-50"
            >
              <FiArrowLeft size={16} />
              Back to live campaign
            </Link>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-purple-700 px-6 py-3.5 text-base font-bold text-white"
            >
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  const raised = Number(fundraising.total_raised);
  const target = Number(fundraising.target_amount);
  const progress = Number(fundraising.progress_percentage);
  const progressWidth = Number.isFinite(progress)
    ? Math.min(Math.max(progress, 0), 100)
    : 0;
  const remaining = Math.max(target - raised, 0);

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F8F7FC] text-[#190D2E]">
      <style>{`
@keyframes pulseDot {
0%, 100% { transform: scale(1); opacity: 1 }
50% { transform: scale(1.5); opacity: 0.5 }
}
@keyframes shimmer {
from { transform: translateX(-100%) }
to { transform: translateX(220%) }
}
.live-dot { animation: pulseDot 1.6s ease-in-out infinite }
.progress-shimmer { animation: shimmer 2.2s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) {
.live-dot, .progress-shimmer { animation: none }
}
`}</style>

      {/* Straight centered glow - no translate, no skew */}
      <div className="pointer-events-none absolute top-0 right-0 left-0 mx-auto h-72 max-w-3xl rounded-full bg-purple-200/40 blur-3xl" />

      {/* Sticky live total */}
      <div className="sticky top-0 z-50 border-b border-purple-100/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-purple-600 uppercase">
              <span className="relative flex h-2 w-2">
                <span className="live-dot absolute h-full w-full rounded-full bg-purple-600" />
                <span className="relative h-2 w-2 rounded-full bg-purple-700" />
              </span>
              Live total raised
            </p>
            <p className="mt-0.5 truncate font-['Bricolage_Grotesque'] text-[30px] leading-none font-extrabold tracking-tight sm:text-[38px]">
              <span className="bg-linear-to-r from-[#6D28D9] to-[#A78BFA] bg-clip-text text-transparent">
                {formatCurrency(animatedRaised, fundraising.currency)}
              </span>
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1.5 text-xs font-bold text-purple-700">
              <FiZap size={13} />
              LIVE
            </span>
            <span className="hidden text-xs font-medium text-gray-400 sm:block">
              {fundraising.contributor_count.toLocaleString("en-NG")}{" "}
              contributors
            </span>
          </div>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-5xl px-5 pt-6 pb-14 sm:px-6">
        {/* Back link + current date */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={liveHref}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-gray-600 shadow-sm ring-1 ring-purple-100 hover:text-purple-700 hover:ring-purple-200"
          >
            <FiArrowLeft size={16} className="text-purple-600" />
            Back to live campaign
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm ring-1 ring-purple-100">
            <FiCalendar className="text-purple-600" size={15} />
            {formatToday()}
          </span>
        </div>

        <div className="mt-6 grid w-full items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          {/* Campaign summary */}
          <section className="w-full overflow-hidden rounded-[28px] bg-white shadow-sm ring-1 ring-purple-100">
            <div className="relative aspect-video w-full bg-purple-100">
              {current.banner_url ? (
                <Image
                  src={current.banner_url}
                  alt={current.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 450px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-purple-500 shadow-sm">
                    <FiImage size={24} />
                  </span>
                  <p className="text-base font-semibold text-purple-700">
                    {current.name}
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#190D2E]/30 via-transparent to-transparent" />
            </div>

            <div className="p-6 sm:p-7">
              <span className="inline-flex rounded-full bg-purple-100 px-3.5 py-1.5 text-xs font-bold tracking-wide text-purple-700 uppercase">
                Campaign contribution
              </span>

              <h1 className="mt-4 font-['Bricolage_Grotesque'] text-[30px] leading-[1.15] font-extrabold sm:text-[34px]">
                {current.name}
              </h1>

              <p className="mt-3 text-base leading-7 text-gray-500">
                Organised by{" "}
                <span className="font-bold text-[#190D2E]">
                  {current.organisation?.name || "Campaign organiser"}
                </span>
              </p>

              <div className="mt-6 rounded-[20px] bg-[#F8F7FC] p-5 ring-1 ring-purple-100/70">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-400">
                      Total raised
                    </p>
                    <p className="mt-1.5 font-['Bricolage_Grotesque'] text-[28px] leading-none font-extrabold text-purple-700">
                      {formatCurrency(animatedRaised, fundraising.currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-400">
                      Fundraising goal
                    </p>
                    <p className="mt-1.5 text-base font-bold text-[#190D2E]">
                      {formatCurrency(target, fundraising.currency)}
                    </p>
                  </div>
                </div>

                <div className="relative mt-5 h-3 overflow-hidden rounded-full bg-purple-100">
                  <div
                    className="relative h-full rounded-full bg-linear-to-r from-purple-700 to-purple-400"
                    style={{ width: `${progressWidth}%` }}
                  >
                    <span className="progress-shimmer absolute inset-y-0 w-1/2 bg-white/40 blur-sm" />
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between text-sm text-gray-500">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-purple-700">
                    <FiTrendingUp size={15} />
                    {progressWidth.toFixed(1)}% raised
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FiUsers size={15} />
                    {fundraising.contributor_count} contributors
                  </span>
                </div>
                <p className="mt-3 text-sm text-gray-500">
                  <span className="font-bold text-[#190D2E]">
                    {formatCurrency(remaining, fundraising.currency)}
                  </span>{" "}
                  remaining to reach the goal.
                </p>
              </div>

              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-purple-100 bg-purple-50/60 p-4">
                <FiShield
                  className="mt-0.5 shrink-0 text-purple-700"
                  size={20}
                />
                <p className="text-sm leading-6 text-gray-600">
                  Your contribution will be processed securely through Paystack.
                  Your payment details are handled by the payment provider.
                </p>
              </div>
            </div>
          </section>

          {/* Contribution form */}
          <section className="w-full rounded-[28px] bg-white p-6 shadow-sm ring-1 ring-purple-100 sm:p-8">
            <div>
              <p className="text-sm font-bold tracking-[0.14em] text-purple-600 uppercase">
                Make a difference
              </p>
              <h2 className="mt-2.5 font-['Bricolage_Grotesque'] text-[30px] leading-tight font-extrabold sm:text-[34px]">
                Support this campaign
              </h2>
              <p className="mt-2.5 text-base leading-7 text-gray-500">
                Every contribution brings this campaign closer to its goal.
              </p>
            </div>

            {!canContribute ? (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <p className="text-lg font-bold text-amber-900">
                  Contributions are currently unavailable.
                </p>
                <p className="mt-2 text-base leading-7 text-amber-800">
                  {campaign.message ||
                    "This campaign is not currently accepting contributions."}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                {/* Amount */}
                <div>
                  <label
                    htmlFor="contribution-amount"
                    className="mb-2.5 block text-base font-bold text-[#190D2E]"
                  >
                    Contribution amount
                  </label>

                  <div className="flex items-center overflow-hidden rounded-2xl border border-purple-200 bg-[#F8F7FC] focus-within:border-purple-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-purple-100">
                    <span className="border-r border-purple-100 px-5 py-5 text-base font-bold text-purple-700">
                      {fundraising.currency}
                    </span>
                    <input
                      id="contribution-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      required
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="Enter amount"
                      className="min-w-0 flex-1 bg-transparent px-5 py-5 text-base font-extrabold text-[#190D2E] outline-none placeholder:text-[18px] placeholder:font-semibold placeholder:text-gray-400"
                    />
                  </div>

                  <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                    {QUICK_AMOUNTS.map((value) => {
                      const active = amount === String(value);
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setAmount(String(value))}
                          className={`rounded-xl px-2 py-3 text-sm font-bold ${
                            active
                              ? "bg-purple-700 text-white shadow-md shadow-purple-600/25"
                              : "bg-purple-50 text-purple-700 ring-1 ring-purple-100 hover:bg-purple-100"
                          }`}
                        >
                          {formatCurrency(value, fundraising.currency)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Donor name */}
                <div>
                  <label
                    htmlFor="donor-name"
                    className="mb-2.5 block text-base font-bold text-[#190D2E]"
                  >
                    Your name
                  </label>
                  <input
                    id="donor-name"
                    type="text"
                    required
                    maxLength={150}
                    autoComplete="name"
                    value={donorName}
                    onChange={(event) => setDonorName(event.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-2xl border border-purple-200 bg-[#F8F7FC] px-5 py-4 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
                  />
                </div>

                {/* Donor email */}
                <div>
                  <label
                    htmlFor="donor-email"
                    className="mb-2.5 block text-base font-bold text-[#190D2E]"
                  >
                    Email address
                  </label>
                  <input
                    id="donor-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={donorEmail}
                    onChange={(event) => setDonorEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-purple-200 bg-[#F8F7FC] px-5 py-4 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
                  />
                  <p className="mt-2.5 text-sm leading-6 text-gray-400">
                    Your email is used for payment processing and will not be
                    displayed publicly.
                  </p>
                </div>

                {/* Message */}
                <div>
                  <label
                    htmlFor="contribution-message"
                    className="mb-2.5 block text-base font-bold text-[#190D2E]"
                  >
                    Message{" "}
                    <span className="font-normal text-gray-400">
                      (optional)
                    </span>
                  </label>
                  <textarea
                    id="contribution-message"
                    rows={3}
                    maxLength={1000}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Leave a message of encouragement..."
                    className="w-full resize-none rounded-2xl border border-purple-200 bg-[#F8F7FC] px-5 py-4 text-base leading-7 text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
                  />
                  <p className="mt-1.5 text-right text-sm text-gray-400">
                    {message.length}/1000
                  </p>
                </div>

                {/* Visibility */}
                <div>
                  <p className="mb-3.5 text-base font-bold text-[#190D2E]">
                    Contribution visibility
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setIsAnonymous(false)}
                      aria-pressed={!isAnonymous}
                      className={`rounded-2xl border p-5 text-left ${
                        !isAnonymous
                          ? "border-purple-500 bg-purple-50 ring-1 ring-purple-500"
                          : "border-purple-100 bg-white hover:bg-purple-50/50"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-[#190D2E]">
                          Public
                        </span>
                        {!isAnonymous && (
                          <FiCheckCircle
                            className="text-purple-700"
                            size={20}
                          />
                        )}
                      </span>
                      <span className="mt-2.5 block text-sm leading-6 text-gray-500">
                        Your name and contribution amount can appear on the
                        campaign&apos;s contributor list.
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsAnonymous(true)}
                      aria-pressed={isAnonymous}
                      className={`rounded-2xl border p-5 text-left ${
                        isAnonymous
                          ? "border-purple-500 bg-purple-50 ring-1 ring-purple-500"
                          : "border-purple-100 bg-white hover:bg-purple-50/50"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-[#190D2E]">
                          Private
                        </span>
                        {isAnonymous && (
                          <FiCheckCircle
                            className="text-purple-700"
                            size={20}
                          />
                        )}
                      </span>
                      <span className="mt-2.5 block text-sm leading-6 text-gray-500">
                        Your name and contribution will not appear publicly.
                      </span>
                    </button>
                  </div>
                </div>
                {/* CONTRIBUTION AGREEMENT */}
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-5 transition-all ${
                    hasAgreed
                      ? "border-purple-200 bg-purple-50/60"
                      : "border-red-200 bg-red-50/40"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={hasAgreed}
                    onChange={(event) => setHasAgreed(event.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-purple-700"
                  />

                  <span className="text-sm leading-7 text-gray-600">
                    By continuing to contribute and support this campaign, you
                    agree that every contribution is voluntary. You are also
                    agreeing to Tippified&apos;s{" "}
                    <Link
                      href="/terms-and-conditions"
                      target="_blank"
                      className="font-bold text-purple-700 underline underline-offset-2"
                      onClick={(event) => event.stopPropagation()}
                    >
                      terms and conditions for crowdfunding
                    </Link>
                    .
                  </span>
                </label>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-base leading-7 text-red-700"
                  >
                    {formError}
                  </div>
                )}

                {/* Continue button - NO animation, completely static */}
                <button
                  type="submit"
                  disabled={submitting || !hasAgreed}
                  className={`flex w-full items-center justify-center gap-3 rounded-2xl bg-linear-to-r from-[#6D28D9] to-[#A78BFA] px-6 py-5 text-lg font-extrabold text-white shadow-[0_18px_36px_-14px_rgba(109,40,217,0.55)] transition-all ${
                    !hasAgreed
                      ? "cursor-not-allowed opacity-40 blur-[1px] saturate-50"
                      : "hover:brightness-105"
                  } disabled:cursor-not-allowed`}
                >
                  {submitting ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Preparing...
                    </>
                  ) : (
                    <>
                      <FiZap size={20} />
                      Start payment
                      <FiArrowRight size={19} />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
                  <FiLock size={14} />
                  Secure payment powered by Paystack
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
