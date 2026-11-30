"use client";

import CampaignNotActivePage from "@/app/CampaignNotActivePage";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FiArrowLeft,
  FiCalendar,
  FiClock,
  FiHeart,
  FiImage,
  FiMapPin,
  FiShield,
  FiUsers,
} from "react-icons/fi";

const API_BASE_URL = "https://api.tippified.com";

interface CampaignGalleryItem {
  id: number;
  image_url: string;
  caption: string | null;
  display_order: number;
}

interface CampaignContribution {
  id: number | string;
  donor_name: string;
  amount: string;
  currency: string;
  contributed_at: string | null;
}

interface CampaignResponse {
  success: boolean;
  campaign: {
    id: number;
    name: string;
    slug: string;
    status: string;
    about: string;
    category: string | null;
    location: string | null;
    target_amount: string;
    total_raised: string;
    currency: string;
    banner_url: string | null;
    start_date: string | null;
    end_date: string | null;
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
  gallery: CampaignGalleryItem[];
  recent_contributions: CampaignContribution[];
  latest_contribution: CampaignContribution | null;
  subscription_active: boolean;
  can_receive_contributions: boolean;
  message?: string;
}

function formatCurrency(amount: string | number, currency: string): string {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) {
    return `${currency} 0`;
  }
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toLocaleString("en-NG")}`;
  }
}

function formatDate(date: string | null): string {
  if (!date) return "Date unavailable";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsedDate);
}

function formatDateTime(date: string | null): string {
  if (!date) return "Recently";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(parsedDate);
}

export default function PublicCampaignPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [campaign, setCampaign] = useState<CampaignResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const fetchCampaign = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/`,
          { signal: controller.signal, cache: "no-store" },
        );
        const data = (await response.json()) as CampaignResponse & {
          detail?: string;
        };
        if (!response.ok || !data.success) {
          throw new Error(data.detail || "Unable to load this campaign.");
        }
        setCampaign(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading this campaign.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    if (slug) fetchCampaign();
    return () => controller.abort();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="w-full max-w-sm rounded-3xl bg-white/80 p-8 text-center shadow-[0_20px_60px_-20px_rgba(109,40,217,0.25)] ring-1 ring-purple-100 backdrop-blur-xl">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-100 border-t-purple-600" />
          <p className="mt-4 text-sm font-semibold text-purple-700">
            Loading campaign...
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Just a moment, getting the details ready.
          </p>
        </div>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-purple-100">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
            <FiHeart size={22} />
          </div>
          <h1 className="mt-4 font-['Bricolage_Grotesque'] text-xl font-bold text-[#190D2E]">
            Campaign unavailable
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            {error || "Campaign not found."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-800"
          >
            <FiArrowLeft />
            Back to Tippified
          </Link>
        </div>
      </div>
    );
  }

  const currentCampaign = campaign.campaign;
  const fundraising = campaign.fundraising;

  if (currentCampaign.status === "approved") {
    return <CampaignNotActivePage campaign={currentCampaign} />;
  }

  if (currentCampaign.status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <p className="text-center text-sm text-gray-600">
          This campaign is currently unavailable.
        </p>
      </div>
    );
  }

  const raisedAmount = Number(fundraising.total_raised);
  const targetAmount = Number(fundraising.target_amount);
  const rawProgress = Number(fundraising.progress_percentage);
  const progressPercentage = Number.isFinite(rawProgress)
    ? Math.max(0, rawProgress)
    : 0;
  const progressBarWidth = Math.min(progressPercentage, 100);
  const contributorCount = fundraising.contributor_count || 0;
  const gallery = campaign.gallery || [];
  const recentContributions = campaign.recent_contributions || [];
  const organisationName =
    currentCampaign.organisation?.name || "Campaign organiser";
  const canReceiveContributions = campaign.can_receive_contributions;
  const contributionUnavailableMessage =
    campaign.message ||
    "Contributions are currently unavailable for this campaign.";

  return (
    <main className="min-h-screen bg-[#F8F7FC] text-[#190D2E]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-purple-100/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="font-['Fredoka'] text-2xl font-bold tracking-tight text-[#6D28D9]"
          >
            tippified
          </Link>
          <Link
            href="/"
            className="rounded-full bg-purple-50 px-4 py-2 text-sm font-medium text-purple-700 transition hover:bg-purple-100"
          >
            Back to Tippified
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-medium text-gray-500 shadow-sm ring-1 ring-purple-100 transition hover:text-purple-700"
        >
          <FiArrowLeft />
          Back
        </Link>

        <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_24px_70px_-28px_rgba(109,40,217,0.28)] ring-1 ring-purple-100">
          {/* Banner */}
          <div className="relative isolate h-60 w-full overflow-hidden bg-linear-to-br from-purple-100 via-purple-50 to-[#EDE9FE] sm:h-85 lg:h-105">
            {currentCampaign.banner_url ? (
              <Image
                src={currentCampaign.banner_url}
                alt={currentCampaign.name}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-white/90 text-3xl text-purple-500 shadow-sm backdrop-blur">
                    <FiHeart />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-purple-700">
                    {currentCampaign.name}
                  </p>
                </div>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#190D2E]/45 via-[#6D28D9]/10 to-transparent" />
            <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-purple-700 shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                {currentCampaign.category || "Campaign"}
              </span>
            </div>
            <div className="absolute top-4 right-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold text-purple-700 shadow-sm backdrop-blur">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-500 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-600" />
                </span>
                LIVE
              </span>
            </div>
          </div>

          <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[1fr_360px] lg:p-8">
            {/* Main */}
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full bg-purple-100 px-3 py-1.5 text-xs font-semibold text-purple-700">
                <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                Active campaign
              </span>

              <h1 className="mt-4 font-['Bricolage_Grotesque'] text-[28px] leading-[1.15] font-extrabold tracking-tight sm:text-4xl">
                {currentCampaign.name}
              </h1>

              <div className="mt-4 flex flex-wrap gap-2 text-[13px] text-gray-500">
                {currentCampaign.location && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1.5">
                    <FiMapPin className="text-purple-600" />
                    {currentCampaign.location}
                  </span>
                )}
                {currentCampaign.start_date && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1.5">
                    <FiCalendar className="text-purple-600" />
                    Started {formatDate(currentCampaign.start_date)}
                  </span>
                )}
                {currentCampaign.end_date && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1.5">
                    <FiClock className="text-purple-600" />
                    Ends {formatDate(currentCampaign.end_date)}
                  </span>
                )}
              </div>

              {/* Latest contribution */}
              {campaign.latest_contribution && (
                <div className="relative mt-7 overflow-hidden rounded-[20px] bg-linear-to-br from-[#6D28D9] via-purple-600 to-[#A78BFA] p-5 text-white shadow-[0_18px_40px_-16px_rgba(109,40,217,0.6)] sm:p-6">
                  <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
                  <div className="relative flex items-center gap-2 text-sm font-semibold text-white/90">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                      <FiHeart size={14} />
                    </span>
                    Latest contribution
                  </div>
                  <div className="relative mt-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 className="font-['Bricolage_Grotesque'] text-2xl font-extrabold sm:text-[28px]">
                        {formatCurrency(
                          campaign.latest_contribution.amount,
                          campaign.latest_contribution.currency,
                        )}
                      </h2>
                      <p className="mt-1 text-sm text-white/80">
                        From {campaign.latest_contribution.donor_name}
                      </p>
                    </div>
                    <p className="rounded-full bg-white/15 px-3 py-1 text-xs text-white/90">
                      {formatDateTime(
                        campaign.latest_contribution.contributed_at,
                      )}
                    </p>
                  </div>
                </div>
              )}

              {/* About */}
              <section className="mt-8 border-t border-purple-100 pt-7">
                <h2 className="font-['Bricolage_Grotesque'] text-xl font-bold">
                  About this campaign
                </h2>
                <div className="mt-3 whitespace-pre-line text-sm leading-8 text-gray-600 sm:text-[15px]">
                  {currentCampaign.about}
                </div>
              </section>

              {/* Organisation */}
              <section className="mt-8 rounded-[20px] bg-linear-to-br from-purple-50 to-white p-5 ring-1 ring-purple-100">
                <p className="text-[11px] font-bold tracking-[0.12em] text-purple-600 uppercase">
                  Organised by
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-purple-600 to-purple-400 text-lg font-bold text-white shadow-sm">
                    {organisationName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-[#190D2E]">
                      {organisationName}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-gray-500">
                      <FiShield size={13} className="text-purple-600" />
                      Verified campaign organiser
                    </p>
                  </div>
                </div>
              </section>

              {/* Gallery - FIXED SIZE */}
              <section className="mt-9">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-['Bricolage_Grotesque'] text-xl font-bold">
                      Campaign gallery
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Images shared by the campaign organiser.
                    </p>
                  </div>
                  {gallery.length > 0 && (
                    <span className="shrink-0 rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
                      {gallery.length}{" "}
                      {gallery.length === 1 ? "image" : "images"}
                    </span>
                  )}
                </div>

                {gallery.length > 0 ? (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {gallery.map((item) => (
                      <figure
                        key={item.id}
                        className="group overflow-hidden rounded-2xl bg-white ring-1 ring-purple-100 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-16px_rgba(109,40,217,0.35)]"
                      >
                        {/* Constrained image area - this stops the blow-up */}
                        <div className="relative aspect-4/3 w-full overflow-hidden bg-purple-50">
                          <Image
                            src={item.image_url}
                            alt={item.caption || currentCampaign.name}
                            fill
                            sizes="(max-width: 640px) 50vw, 33vw"
                            className="object-cover transition duration-500 group-hover:scale-[1.06]"
                          />
                        </div>
                        {item.caption && (
                          <figcaption className="line-clamp-2 px-3 py-2.5 text-xs leading-5 text-gray-600">
                            {item.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 rounded-[20px] border border-dashed border-purple-200 bg-purple-50/40 px-5 py-9 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-purple-400 shadow-sm">
                      <FiImage size={22} />
                    </span>
                    <p className="mt-3 font-semibold text-gray-600">
                      No gallery images yet
                    </p>
                    <p className="mt-1 text-sm text-gray-400">
                      Campaign images will appear here when they are added.
                    </p>
                  </div>
                )}
              </section>

              {/* Supporters */}
              <section className="mt-9 border-t border-purple-100 pt-7">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                    <FiUsers size={17} />
                  </span>
                  <h2 className="font-['Bricolage_Grotesque'] text-xl font-bold">
                    Recent supporters
                  </h2>
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  People who have contributed to this campaign.
                </p>

                {recentContributions.length > 0 ? (
                  <div className="mt-5 divide-y divide-purple-50 overflow-hidden rounded-[20px] bg-white ring-1 ring-purple-100">
                    {recentContributions.map((contribution) => (
                      <div
                        key={contribution.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-4 transition hover:bg-purple-50/50 sm:p-5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-purple-600 to-purple-400 font-bold text-white">
                            {contribution.donor_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#190D2E]">
                              {contribution.donor_name}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-400">
                              {formatDateTime(contribution.contributed_at)}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-purple-50 px-3 py-1.5 text-sm font-bold text-purple-700">
                          {formatCurrency(
                            contribution.amount,
                            contribution.currency,
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 rounded-[20px] border border-dashed border-purple-200 bg-white p-8 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-400">
                      <FiHeart size={22} />
                    </span>
                    <p className="mt-3 font-semibold text-gray-600">
                      No contributions yet
                    </p>
                    <p className="mt-1 text-sm leading-6 text-gray-400">
                      Be among the first to support this campaign when
                      contributions become available.
                    </p>
                  </div>
                )}
              </section>
            </div>

            {/* Sidebar */}
            <aside className="min-w-0">
              <div className="rounded-3xl bg-white/95 p-6 shadow-[0_20px_50px_-20px_rgba(109,40,217,0.25)] ring-1 ring-purple-100 backdrop-blur lg:sticky lg:top-24">
                <p className="text-sm font-medium text-gray-500">
                  Total raised
                </p>
                <h2 className="mt-2 font-['Bricolage_Grotesque'] text-[32px] leading-none font-extrabold tracking-tight wrap-break-words text-[#190D2E]">
                  {formatCurrency(
                    fundraising.total_raised,
                    fundraising.currency,
                  )}
                </h2>
                <p className="mt-3 text-sm text-gray-500">
                  of{" "}
                  <span className="font-semibold text-[#190D2E]">
                    {formatCurrency(
                      fundraising.target_amount,
                      fundraising.currency,
                    )}
                  </span>{" "}
                  target
                </p>

                <div className="mt-6">
                  <div className="h-2.5 overflow-hidden rounded-full bg-purple-100">
                    <div
                      className="h-full rounded-full bg-linear-to-r from-purple-600 to-purple-400 shadow-[0_0_12px_rgba(109,40,217,0.5)] transition-all duration-700"
                      style={{ width: `${progressBarWidth}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      Fundraising progress
                    </span>
                    <span className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-700">
                      {progressPercentage.toFixed(2)}%
                    </span>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-linear-to-br from-purple-50 to-white p-4 ring-1 ring-purple-100/70">
                    <p className="text-xs font-medium text-gray-500">
                      Supporters
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-[#190D2E]">
                      {contributorCount.toLocaleString("en-NG")}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-linear-to-br from-purple-50 to-white p-4 ring-1 ring-purple-100/70">
                    <p className="text-xs font-medium text-gray-500">
                      Remaining
                    </p>
                    <p className="mt-2 text-[15px] leading-tight font-extrabold wrap-break-words text-[#190D2E]">
                      {formatCurrency(
                        Math.max(targetAmount - raisedAmount, 0),
                        fundraising.currency,
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled
                  className="mt-6 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#6D28D9] to-purple-500 px-5 py-4 font-bold text-white opacity-60 shadow-lg shadow-purple-600/25"
                >
                  <FiHeart />
                  Contribute
                </button>
                <p className="mt-3 text-center text-xs leading-5 text-gray-400">
                  {canReceiveContributions
                    ? "Online contributions will be available soon."
                    : contributionUnavailableMessage}
                </p>

                <div className="mt-6 border-t border-purple-100 pt-5">
                  <div className="flex items-start gap-3 rounded-2xl bg-purple-50/70 p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600 shadow-sm">
                      <FiShield size={18} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">
                        Support with confidence
                      </p>
                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        This campaign is hosted on Tippified. Contribution
                        processing will be available once checkout is
                        implemented.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-gray-400">
          Campaign reference: {slug}
        </p>
      </div>

      <footer className="border-t border-purple-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-6 text-sm text-gray-500 sm:flex-row sm:px-8">
          <p className="font-['Fredoka'] font-semibold text-[#6D28D9]">
            Powered by Tippified
          </p>
          <p>Discover. Celebrate. Support.</p>
        </div>
      </footer>
    </main>
  );
}
