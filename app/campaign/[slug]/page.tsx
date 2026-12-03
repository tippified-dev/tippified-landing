"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiChevronRight,
  FiClock,
  FiMessageCircle,
  FiSpeaker,
  FiTrendingUp,
  FiUsers,
  FiX,
  FiZap,
} from "react-icons/fi";

const API_BASE_URL = "https://api.tippified.com";

/* ---------- Types ---------- */

interface CampaignAnnouncement {
  id?: number;
  message: string;
  updated_at?: string;
}

interface CampaignAnnouncementResponse {
  announcement: CampaignAnnouncement;
}

interface ContributionItem {
  id: number | string;
  donor_name: string;
  amount: string | number;
  currency: string;
  created_at: string;
  is_anonymous?: boolean;
  message?: string;
}

interface CommentItem {
  id: number | string;
  author_name: string;
  message: string;
  created_at: string;
}

interface Props {
  campaignId: string | number;
  campaignName: string;
  bannerUrl: string | null;
  initialAnnouncement?: CampaignAnnouncement | null;
  contributions?: ContributionItem[] | null;
  comments?: CommentItem[] | null;
}

function formatCurrency(amount: string | number, currency: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${currency} 0`;
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-NG")}`;
  }
}

function formatDate(value?: string): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function formatTimeAgo(value?: string): string {
  if (!value) return "";
  const d = new Date(value).getTime();
  if (Number.isNaN(d)) return "";
  const diff = Date.now() - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}

/* ---------- Component ---------- */

export default function OrganizerAnnouncementHistory({
  campaignId,
  campaignName,
  bannerUrl,
  initialAnnouncement,
  contributions = [],
  comments = [],
}: Props) {
  const [announcement, setAnnouncement] = useState<CampaignAnnouncement | null>(
    initialAnnouncement ?? null,
  );
  const [announcementMessage, setAnnouncementMessage] = useState(
    initialAnnouncement?.message ?? "",
  );
  const [announcementSaving, setAnnouncementSaving] = useState(false);
  const [announcementError, setAnnouncementError] = useState("");
  const [announcementSuccess, setAnnouncementSuccess] = useState("");

  const [showHistory, setShowHistory] = useState(false);
  const [historyTab, setHistoryTab] = useState<"contributions" | "comments">(
    "contributions",
  );
  const [modalMounted, setModalMounted] = useState(false);

  // FIX: never crash if parent passes undefined / null
  const safeContributions = useMemo<ContributionItem[]>(
    () => (Array.isArray(contributions) ? contributions : []),
    [contributions],
  );

  const safeComments = useMemo<CommentItem[]>(
    () => (Array.isArray(comments) ? comments : []),
    [comments],
  );
  const recentContributions = useMemo(
    () => safeContributions.slice(0, 5),
    [safeContributions],
  );
  const recentComments = useMemo(
    () => safeComments.slice(0, 5),
    [safeComments],
  );

  const totalRaised = useMemo(
    () => safeContributions.reduce((sum, c) => sum + Number(c.amount || 0), 0),
    [safeContributions],
  );

  // Lock scroll when modal is open + mount animation
  useEffect(() => {
    if (showHistory) {
      setModalMounted(false);
      const raf = requestAnimationFrame(() => setModalMounted(true));
      document.body.style.overflow = "hidden";
      return () => {
        cancelAnimationFrame(raf);
        document.body.style.overflow = "";
      };
    }
    document.body.style.overflow = "";
  }, [showHistory]);

  // Close on Escape
  useEffect(() => {
    if (!showHistory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowHistory(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showHistory]);

  const openHistory = (tab: "contributions" | "comments") => {
    setHistoryTab(tab);
    setShowHistory(true);
  };

  /* --- Your exact save logic, kept --- */
  const handleSaveAnnouncement = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const message = announcementMessage.trim();

    if (!message) {
      setAnnouncementError("Please enter an announcement.");
      return;
    }

    if (message.length > 500) {
      setAnnouncementError("Announcement cannot exceed 500 characters.");
      return;
    }

    try {
      setAnnouncementSaving(true);
      setAnnouncementError("");
      setAnnouncementSuccess("");

      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );

      const csrfData = (await csrfResponse.json()) as {
        csrfToken?: unknown;
      };

      if (!csrfResponse.ok || typeof csrfData.csrfToken !== "string") {
        throw new Error("Unable to obtain CSRF protection token.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/announcement/`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({ message }),
        },
      );

      const data = (await response.json()) as CampaignAnnouncementResponse;

      if (!response.ok || !data.announcement) {
        throw new Error("Unable to publish your announcement.");
      }

      setAnnouncement(data.announcement);
      setAnnouncementMessage(data.announcement.message);
      setAnnouncementSuccess("Your announcement has been published.");
    } catch (err: unknown) {
      setAnnouncementError(
        err instanceof Error
          ? err.message
          : "Something went wrong while publishing your announcement.",
      );
    } finally {
      setAnnouncementSaving(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F8F7FC] text-[#190D2E]">
      <style>{`
@keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
@keyframes riseIn { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
@keyframes modalIn { from { opacity: 0; transform: translateY(28px) scale(0.98) } to { opacity: 1; transform: translateY(0) scale(1) } }
@keyframes tabIn { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: translateY(0) } }
@keyframes pulseDot { 0%,100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.5); opacity: .5 } }
.anim-fade { animation: fadeIn .25s ease both }
.anim-rise { animation: riseIn .45s cubic-bezier(.22,1,.36,1) both }
.anim-rise-1 { animation: riseIn .45s .05s cubic-bezier(.22,1,.36,1) both }
.anim-rise-2 { animation: riseIn .45s .1s cubic-bezier(.22,1,.36,1) both }
.anim-rise-3 { animation: riseIn .45s .15s cubic-bezier(.22,1,.36,1) both }
.anim-modal { animation: modalIn .38s cubic-bezier(.22,1,.36,1) both }
.anim-tab { animation: tabIn .3s ease both }
.live-dot { animation: pulseDot 1.6s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) {
.anim-fade,.anim-rise,.anim-rise-1,.anim-rise-2,.anim-rise-3,.anim-modal,.anim-tab,.live-dot { animation: none }
}
`}</style>

      <div className="mx-auto w-full max-w-5xl px-5 pt-5 pb-10 sm:px-6">
        {/* Header */}
        <div className="anim-rise flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-purple-600 uppercase">
              <span className="relative flex h-2 w-2">
                <span className="live-dot absolute h-full w-full rounded-full bg-purple-600" />
                <span className="relative h-2 w-2 rounded-full bg-purple-700" />
              </span>
              Organizer studio
            </p>
            <h1 className="mt-1 font-['Bricolage_Grotesque'] text-[28px] leading-tight font-extrabold sm:text-[32px]">
              {campaignName}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-bold text-gray-600 shadow-sm ring-1 ring-purple-100">
              <FiUsers size={15} className="text-purple-600" />
              {safeContributions.length} supporters
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-700 px-3.5 py-2 text-sm font-bold text-white shadow-md shadow-purple-600/25">
              <FiTrendingUp size={15} />
              {formatCurrency(
                totalRaised,
                safeContributions[0]?.currency || "NGN",
              )}
            </span>
          </div>
        </div>

        {/* ===== ANNOUNCEMENT + BANNER — TIGHT GAP ===== */}
        <div className="mt-5 space-y-4">
          {/* Announcement */}
          <section className="anim-rise-1 overflow-hidden rounded-[28px] bg-white shadow-sm ring-1 ring-purple-100">
            <div className="flex items-start gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
                <FiSpeaker size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-['Bricolage_Grotesque'] text-lg font-extrabold">
                    Organizer announcement
                  </h2>
                  {announcement?.updated_at && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400">
                      <FiClock size={13} />
                      Updated {formatTimeAgo(announcement.updated_at)}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm leading-6 text-gray-500">
                  Share an update with your supporters. It appears at the top of
                  your live campaign page.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveAnnouncement} className="p-5 sm:p-6">
              <textarea
                value={announcementMessage}
                onChange={(e) => setAnnouncementMessage(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="e.g. Thank you all — we just hit 70%! New update coming tomorrow..."
                className="w-full resize-none rounded-2xl border border-purple-200 bg-[#F8F7FC] px-5 py-4 text-base leading-7 text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
              />
              <div className="mt-2 flex items-center justify-between">
                <p className="text-sm text-gray-400">
                  {announcementMessage.length}/500
                </p>
                <p className="hidden text-sm text-gray-400 sm:block">
                  Supporters see this instantly on the live page.
                </p>
              </div>

              {announcementError && (
                <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {announcementError}
                </p>
              )}
              {announcementSuccess && (
                <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                  <FiCheckCircle size={16} />
                  {announcementSuccess}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={announcementSaving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-[#6D28D9] to-[#A78BFA] px-6 py-3.5 text-base font-extrabold text-white shadow-[0_14px_28px_-12px_rgba(109,40,217,0.6)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {announcementSaving ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <FiZap size={17} />
                      Publish announcement
                    </>
                  )}
                </button>
                {announcement && (
                  <span className="rounded-full bg-purple-50 px-3.5 py-2 text-sm font-bold text-purple-700 ring-1 ring-purple-100">
                    Live now
                  </span>
                )}
              </div>

              {announcement && (
                <div className="mt-4 rounded-2xl bg-purple-50/70 p-4 ring-1 ring-purple-100">
                  <p className="text-xs font-bold tracking-wide text-purple-600 uppercase">
                    Currently live
                  </p>
                  <p className="mt-1.5 text-base leading-7 text-[#190D2E]">
                    {announcement.message}
                  </p>
                </div>
              )}
            </form>
          </section>

          {/* Banner — directly under announcement, no big gap */}
          <section className="anim-rise-2 overflow-hidden rounded-[28px] bg-white shadow-sm ring-1 ring-purple-100">
            <div className="relative aspect-21/8 w-full overflow-hidden bg-purple-100 sm:aspect-21/7">
              {bannerUrl ? (
                <Image
                  src={bannerUrl}
                  alt={campaignName}
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 900px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <p className="font-['Bricolage_Grotesque'] text-xl font-extrabold text-purple-700">
                    {campaignName}
                  </p>
                  <p className="text-sm text-purple-500">
                    No banner yet — your campaign still looks premium.
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#190D2E]/35 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-purple-700 shadow-sm">
                  <FiCalendar size={13} />
                  Live campaign
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#190D2E]/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                  {safeContributions.length} contributions
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* ===== RECENT HISTORY — 5 + 5 ONLY ===== */}
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
          {/* Recent contributions */}
          <section className="anim-rise-2 rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-purple-100 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
                  <FiTrendingUp size={18} />
                </span>
                <div>
                  <h3 className="font-['Bricolage_Grotesque'] text-lg leading-tight font-extrabold">
                    Recent contributions
                  </h3>
                  <p className="text-sm text-gray-400">
                    Latest {Math.min(5, safeContributions.length)} of{" "}
                    {safeContributions.length}
                  </p>
                </div>
              </div>
              {safeContributions.length > 5 && (
                <button
                  type="button"
                  onClick={() => openHistory("contributions")}
                  aria-label="View full contributions history"
                  className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-700 text-white shadow-md shadow-purple-600/25 hover:bg-purple-800"
                >
                  <FiArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </button>
              )}
            </div>

            <div className="mt-5 space-y-3">
              {recentContributions.length === 0 ? (
                <p className="rounded-2xl bg-[#F8F7FC] p-5 text-center text-sm leading-6 text-gray-500 ring-1 ring-purple-100/70">
                  No contributions yet. Share your campaign to get the first
                  one.
                </p>
              ) : (
                recentContributions.map((c, i) => (
                  <div
                    key={c.id}
                    style={{ animationDelay: `${i * 40}ms` }}
                    className="anim-rise flex items-center gap-3 rounded-2xl bg-[#F8F7FC] p-3.5 ring-1 ring-purple-100/70"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-700 text-sm font-extrabold text-white">
                      {(c.is_anonymous
                        ? "A"
                        : c.donor_name?.[0] || "S"
                      ).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-bold text-[#190D2E]">
                        {c.is_anonymous ? "Anonymous" : c.donor_name}
                      </p>
                      <p className="text-sm text-gray-400">
                        {formatTimeAgo(c.created_at)} ·{" "}
                        {formatDate(c.created_at)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-purple-100 px-3 py-1.5 text-sm font-extrabold text-purple-700">
                      {formatCurrency(c.amount, c.currency)}
                    </span>
                  </div>
                ))
              )}
            </div>

            {safeContributions.length > 5 && (
              <button
                type="button"
                onClick={() => openHistory("contributions")}
                className="mt-4 flex w-full items-center justify-between rounded-2xl bg-purple-50 px-4 py-3.5 text-left text-sm font-bold text-purple-700 ring-1 ring-purple-100 hover:bg-purple-100"
              >
                View full contributions history
                <FiChevronRight size={18} />
              </button>
            )}
          </section>

          {/* Recent comments */}
          <section className="anim-rise-3 rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-purple-100 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
                  <FiMessageCircle size={18} />
                </span>
                <div>
                  <h3 className="font-['Bricolage_Grotesque'] text-lg leading-tight font-extrabold">
                    Recent comments
                  </h3>
                  <p className="text-sm text-gray-400">
                    Latest {Math.min(5, safeComments.length)} of{" "}
                    {safeComments.length}
                  </p>
                </div>
              </div>
              {safeComments.length > 5 && (
                <button
                  type="button"
                  onClick={() => openHistory("comments")}
                  aria-label="View full comments history"
                  className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-700 text-white shadow-md shadow-purple-600/25 hover:bg-purple-800"
                >
                  <FiArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </button>
              )}
            </div>

            <div className="mt-5 space-y-3">
              {recentComments.length === 0 ? (
                <p className="rounded-2xl bg-[#F8F7FC] p-5 text-center text-sm leading-6 text-gray-500 ring-1 ring-purple-100/70">
                  No comments yet. Supporters can leave encouragement on the
                  live page.
                </p>
              ) : (
                recentComments.map((cm, i) => (
                  <div
                    key={cm.id}
                    style={{ animationDelay: `${i * 40}ms` }}
                    className="anim-rise rounded-2xl bg-[#F8F7FC] p-4 ring-1 ring-purple-100/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-base font-bold text-[#190D2E]">
                        {cm.author_name}
                      </p>
                      <span className="shrink-0 text-xs font-semibold text-gray-400">
                        {formatTimeAgo(cm.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-gray-600">
                      {cm.message}
                    </p>
                  </div>
                ))
              )}
            </div>

            {safeComments.length > 5 && (
              <button
                type="button"
                onClick={() => openHistory("comments")}
                className="mt-4 flex w-full items-center justify-between rounded-2xl bg-purple-50 px-4 py-3.5 text-left text-sm font-bold text-purple-700 ring-1 ring-purple-100 hover:bg-purple-100"
              >
                View full comments history
                <FiChevronRight size={18} />
              </button>
            )}
          </section>
        </div>
      </div>

      {/* ===== FULL HISTORY MODAL ===== */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          {/* Overlay */}
          <button
            type="button"
            aria-label="Close history"
            onClick={() => setShowHistory(false)}
            className={`anim-fade absolute inset-0 bg-[#190D2E]/55 backdrop-blur-sm transition-opacity duration-300 ${
              modalMounted ? "opacity-100" : "opacity-0"
            }`}
          />
          {/* Panel */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full history"
            className={`anim-modal relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl ring-1 ring-purple-100 sm:rounded-[28px] ${
              modalMounted ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-purple-100 p-5 sm:p-6">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-purple-600 uppercase">
                  Full history
                </p>
                <h3 className="mt-1 font-['Bricolage_Grotesque'] text-[22px] leading-tight font-extrabold">
                  {campaignName}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {safeContributions.length} contributions ·{" "}
                  {safeComments.length} comments
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                aria-label="Close"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F8F7FC] text-gray-600 ring-1 ring-purple-100 hover:bg-purple-50 hover:text-purple-700"
              >
                <FiX size={19} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 p-4 pb-0 sm:px-6">
              <button
                type="button"
                onClick={() => setHistoryTab("contributions")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold transition-colors ${
                  historyTab === "contributions"
                    ? "bg-purple-700 text-white shadow-md shadow-purple-600/25"
                    : "bg-[#F8F7FC] text-gray-600 ring-1 ring-purple-100 hover:bg-purple-50"
                }`}
              >
                <FiTrendingUp size={16} />
                Contributions ({safeContributions.length})
              </button>
              <button
                type="button"
                onClick={() => setHistoryTab("comments")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold transition-colors ${
                  historyTab === "comments"
                    ? "bg-purple-700 text-white shadow-md shadow-purple-600/25"
                    : "bg-[#F8F7FC] text-gray-600 ring-1 ring-purple-100 hover:bg-purple-50"
                }`}
              >
                <FiMessageCircle size={16} />
                Comments ({safeComments.length})
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {historyTab === "contributions" ? (
                <div key="contributions" className="anim-tab space-y-3">
                  {safeContributions.length === 0 ? (
                    <p className="rounded-2xl bg-[#F8F7FC] p-6 text-center text-sm text-gray-500">
                      No contributions yet.
                    </p>
                  ) : (
                    safeContributions.map((c, i) => (
                      <div
                        key={c.id}
                        style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
                        className="anim-rise flex items-start gap-3 rounded-2xl bg-[#F8F7FC] p-4 ring-1 ring-purple-100/70"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-purple-700 text-sm font-extrabold text-white">
                          {(c.is_anonymous
                            ? "A"
                            : c.donor_name?.[0] || "S"
                          ).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-base font-bold text-[#190D2E]">
                              {c.is_anonymous ? "Anonymous" : c.donor_name}
                            </p>
                            <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-extrabold text-purple-700">
                              {formatCurrency(c.amount, c.currency)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm text-gray-400">
                            {formatDate(c.created_at)} ·{" "}
                            {formatTimeAgo(c.created_at)}
                          </p>
                          {c.message && (
                            <p className="mt-2 text-sm leading-6 text-gray-600">
                              “{c.message}”
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div key="comments" className="anim-tab space-y-3">
                  {safeComments.length === 0 ? (
                    <p className="rounded-2xl bg-[#F8F7FC] p-6 text-center text-sm text-gray-500">
                      No comments yet.
                    </p>
                  ) : (
                    safeComments.map((cm, i) => (
                      <div
                        key={cm.id}
                        style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
                        className="anim-rise rounded-2xl bg-[#F8F7FC] p-4 ring-1 ring-purple-100/70"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-base font-bold text-[#190D2E]">
                            {cm.author_name}
                          </p>
                          <span className="shrink-0 text-xs font-semibold text-gray-400">
                            {formatDate(cm.created_at)} ·{" "}
                            {formatTimeAgo(cm.created_at)}
                          </span>
                        </div>
                        <p className="mt-2 text-base leading-7 text-gray-600">
                          {cm.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-purple-100 p-4 sm:px-6">
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="w-full rounded-2xl bg-[#190D2E] py-3.5 text-base font-extrabold text-white"
              >
                Close history
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
