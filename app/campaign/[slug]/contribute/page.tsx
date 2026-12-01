"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiHeart,
  FiLock,
  FiShield,
  FiUsers,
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

  if (!Number.isFinite(value)) {
    return `${currency} 0`;
  }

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

export default function CampaignContributionPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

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
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-100 border-t-purple-700" />
          <p className="mt-4 text-sm font-semibold text-purple-700">
            Loading campaign...
          </p>
        </div>
      </main>
    );
  }

  if (pageError || !campaign || !current || !fundraising) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-purple-100">
          <h1 className="font-['Bricolage_Grotesque'] text-xl font-bold text-[#190D2E]">
            Campaign unavailable
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            {pageError || "We couldn't find this campaign."}
          </p>
          <Link
            href={`/campaign/${encodeURIComponent(slug)}`}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white"
          >
            <FiArrowLeft size={15} />
            Back to campaign
          </Link>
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

  return (
    <main className="min-h-screen bg-[#F8F7FC] px-4 py-7 text-[#190D2E] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          href={`/campaign/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-purple-700"
        >
          <FiArrowLeft size={17} />
          Back to campaign
        </Link>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          {/* Campaign summary */}
          <section className="overflow-hidden rounded-[28px] bg-white shadow-sm ring-1 ring-purple-100">
            <div className="relative aspect-video bg-purple-100">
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
                <div className="flex h-full items-center justify-center p-6 text-center">
                  <FiHeart size={40} className="text-purple-400" />
                </div>
              )}
            </div>

            <div className="p-5 sm:p-6">
              <span className="inline-flex rounded-full bg-purple-100 px-3 py-1.5 text-[11px] font-bold tracking-wide text-purple-700 uppercase">
                Campaign contribution
              </span>

              <h1 className="mt-4 font-['Bricolage_Grotesque'] text-2xl leading-tight font-extrabold sm:text-3xl">
                {current.name}
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Organised by{" "}
                <span className="font-semibold text-[#190D2E]">
                  {current.organisation?.name || "Campaign organiser"}
                </span>
              </p>

              <div className="mt-6 rounded-2xl bg-[#F8F7FC] p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-gray-400">
                      Total raised
                    </p>
                    <p className="mt-1 font-['Bricolage_Grotesque'] text-2xl font-extrabold text-purple-700">
                      {formatCurrency(raised, fundraising.currency)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold text-gray-400">
                      Fundraising goal
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#190D2E]">
                      {formatCurrency(target, fundraising.currency)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-purple-100">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-purple-700 to-purple-400 transition-all"
                    style={{ width: `${progressWidth}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                  <span>{progressWidth.toFixed(1)}% raised</span>
                  <span className="inline-flex items-center gap-1">
                    <FiUsers size={13} />
                    {fundraising.contributor_count} contributors
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-purple-100 bg-purple-50/60 p-4">
                <FiShield
                  className="mt-0.5 shrink-0 text-purple-700"
                  size={18}
                />
                <p className="text-xs leading-5 text-gray-600">
                  Your contribution will be processed securely through Paystack.
                  Your payment details are handled by the payment provider.
                </p>
              </div>
            </div>
          </section>

          {/* Contribution form */}
          <section className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-purple-100 sm:p-7">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-purple-600 uppercase">
                Make a difference
              </p>
              <h2 className="mt-2 font-['Bricolage_Grotesque'] text-2xl font-extrabold sm:text-3xl">
                Support this campaign
              </h2>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                Every contribution brings this campaign closer to its goal.
              </p>
            </div>

            {!canContribute ? (
              <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <p className="font-bold text-amber-900">
                  Contributions are currently unavailable.
                </p>
                <p className="mt-1 text-sm leading-6 text-amber-800">
                  {campaign.message ||
                    "This campaign is not currently accepting contributions."}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                {/* Amount */}
                <div>
                  <label
                    htmlFor="contribution-amount"
                    className="mb-2 block text-sm font-bold text-[#190D2E]"
                  >
                    Contribution amount
                  </label>

                  <div className="flex items-center overflow-hidden rounded-2xl border border-purple-200 bg-[#F8F7FC] transition focus-within:border-purple-500 focus-within:bg-white">
                    <span className="border-r border-purple-100 px-4 py-4 text-sm font-bold text-purple-700">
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
                      className="min-w-0 flex-1 bg-transparent px-4 py-4 text-lg font-bold text-[#190D2E] outline-none placeholder:text-gray-400"
                    />
                  </div>
                </div>

                {/* Donor name */}
                <div>
                  <label
                    htmlFor="donor-name"
                    className="mb-2 block text-sm font-bold text-[#190D2E]"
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
                    className="w-full rounded-2xl border border-purple-200 bg-[#F8F7FC] px-4 py-4 text-sm text-[#190D2E] outline-none transition placeholder:text-gray-400 focus:border-purple-500 focus:bg-white"
                  />
                </div>

                {/* Donor email */}
                <div>
                  <label
                    htmlFor="donor-email"
                    className="mb-2 block text-sm font-bold text-[#190D2E]"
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
                    className="w-full rounded-2xl border border-purple-200 bg-[#F8F7FC] px-4 py-4 text-sm text-[#190D2E] outline-none transition placeholder:text-gray-400 focus:border-purple-500 focus:bg-white"
                  />
                  <p className="mt-2 text-xs leading-5 text-gray-400">
                    Your email is used for payment processing and will not be
                    displayed publicly.
                  </p>
                </div>

                {/* Message */}
                <div>
                  <label
                    htmlFor="contribution-message"
                    className="mb-2 block text-sm font-bold text-[#190D2E]"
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
                    className="w-full resize-none rounded-2xl border border-purple-200 bg-[#F8F7FC] px-4 py-4 text-sm leading-6 text-[#190D2E] outline-none transition placeholder:text-gray-400 focus:border-purple-500 focus:bg-white"
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {message.length}/1000
                  </p>
                </div>

                {/* Public / private contribution */}
                <div>
                  <p className="mb-3 text-sm font-bold text-[#190D2E]">
                    Contribution visibility
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setIsAnonymous(false)}
                      aria-pressed={!isAnonymous}
                      className={`rounded-2xl border p-4 text-left transition ${
                        !isAnonymous
                          ? "border-purple-500 bg-purple-50 ring-1 ring-purple-500"
                          : "border-purple-100 bg-white hover:bg-purple-50/50"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#190D2E]">
                          Public
                        </span>
                        {!isAnonymous && (
                          <FiCheckCircle
                            className="text-purple-700"
                            size={18}
                          />
                        )}
                      </span>
                      <span className="mt-2 block text-xs leading-5 text-gray-500">
                        Your name and contribution amount can appear on the
                        campaign&apos;s contributor list.
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsAnonymous(true)}
                      aria-pressed={isAnonymous}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isAnonymous
                          ? "border-purple-500 bg-purple-50 ring-1 ring-purple-500"
                          : "border-purple-100 bg-white hover:bg-purple-50/50"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#190D2E]">
                          Private
                        </span>
                        {isAnonymous && (
                          <FiCheckCircle
                            className="text-purple-700"
                            size={18}
                          />
                        )}
                      </span>
                      <span className="mt-2 block text-xs leading-5 text-gray-500">
                        Your name and contribution will not appear publicly.
                      </span>
                    </button>
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-3 rounded-2xl bg-linear-to-r from-[#6D28D9] to-[#A78BFA] px-6 py-5 text-base font-extrabold text-white shadow-[0_18px_36px_-14px_rgba(109,40,217,0.55)] transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Preparing secure payment...
                    </>
                  ) : (
                    <>
                      <FiHeart size={19} />
                      Continue to payment
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                  <FiLock size={13} />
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
