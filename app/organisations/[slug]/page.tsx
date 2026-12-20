"use client";

import ProCrestBadge from "@/app/components/ProCrestBadge";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FiArrowUpRight,
  FiAward,
  FiCalendar,
  FiFileText,
  FiFlag,
  FiHeart,
  FiInfo,
  FiLayers,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSend,
  FiShare2,
  FiShield,
  FiThumbsUp,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";

import {
  FaFacebookF,
  FaInstagram,
  FaTiktok,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";

const API_BASE_URL = "https://api.tippified.com";

interface Organisation {
  name: string;
  slug: string;
  about: string;
  city: string;
  email: string;
  phone_number: string;
  cac_number: string;
  has_verified_badge: boolean;
  achieved_campaigns: number;
  country: string;
  logo_url: string | null;
  cover_image_url: string | null;
  number_of_campaigns: number;
  lifetime_total_raised: string;
  approval_count: number;
  created_at: string;
  instagram_url?: string;
  twitter_url?: string;
  facebook_url?: string;
  tiktok_url?: string;
  youtube_url?: string;
}

interface OrganisationCampaign {
  id: number;
  name: string;
  slug: string;
  status: string;
  about: string;
  category: string | null;
  location: string;
  target_amount: string;
  total_raised: string;
  currency: string;
  banner_url: string | null;
  published_at: string | null;
}

interface OrganisationResponse {
  success: boolean;
  organisation: Organisation;
  campaigns: OrganisationCampaign[];
}

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
};

export default function PublicOrganisationPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [data, setData] = useState<OrganisationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvalEmail, setApprovalEmail] = useState("");
  const [approvalOtp, setApprovalOtp] = useState("");
  const [approvalStep, setApprovalStep] = useState<"email" | "otp">("email");
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [approvalMessage, setApprovalMessage] = useState("");
  const [approvalError, setApprovalError] = useState("");
  const [approvalCount, setApprovalCount] = useState(0);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportEmail, setReportEmail] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [reportError, setReportError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [shareError, setShareError] = useState("");
  // CAMPAIGN REQUEST
  const [showCampaignRequest, setShowCampaignRequest] = useState(false);
  const [campaignRequestLoading, setCampaignRequestLoading] = useState(false);
  const [campaignRequestError, setCampaignRequestError] = useState("");
  const [campaignRequestSuccess, setCampaignRequestSuccess] = useState("");
  const [campaignRequestReference, setCampaignRequestReference] = useState("");

  const [campaignRequestForm, setCampaignRequestForm] = useState({
    full_name: "",
    phone_number: "",
    email: "",
    location: "",
    campaign_description: "",
  });

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    async function fetchOrganisation() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/public/organisations/${encodeURIComponent(slug)}/`,
          {
            method: "GET",
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
        );
        const result: unknown = await response.json();

        if (!response.ok) throw new Error("Organisation not found.");
        if (
          typeof result !== "object" ||
          result === null ||
          !("success" in result) ||
          !("organisation" in result) ||
          !("campaigns" in result)
        ) {
          throw new Error("Unable to load this organisation.");
        }
        const parsed = result as OrganisationResponse;

        if (!parsed.success)
          throw new Error("Unable to load this organisation.");

        console.log("PUBLIC ORGANISATION API RESPONSE:", parsed);

        console.log("PHONE NUMBER FROM API:", parsed.organisation.phone_number);

        setData(parsed);
        setApprovalCount(parsed.organisation.approval_count ?? 0);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    fetchOrganisation();
    return () => controller.abort();
  }, [slug]);

  const requestApprovalOtp = async () => {
    setApprovalError("");
    setApprovalMessage("");
    if (!approvalEmail.trim()) {
      setApprovalError("Please enter your support email.");
      return;
    }
    try {
      setApprovalLoading(true);
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/organisations/${encodeURIComponent(slug)}/approvals/request-otp/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ email: approvalEmail.trim().toLowerCase() }),
        },
      );
      const result = (await response.json()) as { detail?: string };
      if (!response.ok)
        throw new Error(
          result.detail || "Unable to send your verification code.",
        );
      setApprovalStep("otp");
      setApprovalMessage(
        result.detail || "A verification code has been sent to your email.",
      );
    } catch (err: unknown) {
      setApprovalError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setApprovalLoading(false);
    }
  };

  const verifyApprovalOtp = async () => {
    setApprovalError("");
    setApprovalMessage("");
    if (!/^\d{6}$/.test(approvalOtp.trim())) {
      setApprovalError("Enter your six-digit verification code.");
      return;
    }
    try {
      setApprovalLoading(true);
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/organisations/${encodeURIComponent(slug)}/approvals/verify-otp/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: approvalEmail.trim().toLowerCase(),
            otp: approvalOtp.trim(),
          }),
        },
      );
      const result = (await response.json()) as {
        detail?: string;
        approved?: boolean;
      };
      if (!response.ok)
        throw new Error(result.detail || "Unable to verify your approval.");
      setApprovalCount((count) => count + 1);
      setApprovalOtp("");
      setApprovalEmail("");
      setApprovalStep("email");
      setApprovalMessage(
        result.detail || "Your approval has been recorded successfully.",
      );
    } catch (err: unknown) {
      setApprovalError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setApprovalLoading(false);
    }
  };

  const submitOrganisationReport = async () => {
    setReportError("");
    setReportMessage("");
    if (!reportReason) {
      setReportError("Please select a reason for your report.");
      return;
    }
    if (reportDescription.trim().length < 20) {
      setReportError(
        "Please provide at least 20 characters describing the issue.",
      );
      return;
    }
    if (reportDescription.trim().length > 5000) {
      setReportError("Your report cannot exceed 5000 characters.");
      return;
    }
    try {
      setReportLoading(true);
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/organisations/${encodeURIComponent(slug)}/reports/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            reporter_email: reportEmail.trim().toLowerCase(),
            reason: reportReason,
            description: reportDescription.trim(),
          }),
        },
      );
      const result = (await response.json()) as {
        detail?: string;
        success?: boolean;
      };
      if (!response.ok) {
        throw new Error(
          result.detail ||
            "Unable to submit your report. Please check your information and try again.",
        );
      }
      setReportMessage(
        result.detail ||
          "Your report has been submitted successfully. Thank you for helping keep Tippified safe.",
      );
      setReportEmail("");
      setReportReason("");
      setReportDescription("");
      setShowReportForm(false);
    } catch (err: unknown) {
      setReportError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setReportLoading(false);
    }
  };

  const submitCampaignRequest = async () => {
    setCampaignRequestError("");
    setCampaignRequestSuccess("");

    try {
      setCampaignRequestLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/organisations/${encodeURIComponent(slug)}/campaign-requests/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(campaignRequestForm),
        },
      );

      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
        detail?: string;
        reference?: string;
        errors?: Record<string, string[]>;
      };

      if (!response.ok) {
        const validationErrors = result.errors
          ? Object.entries(result.errors)
              .map(
                ([field, messages]) =>
                  `${field.replaceAll("_", " ")}: ${messages.join(" ")}`,
              )
              .join(" ")
          : "";

        throw new Error(
          validationErrors ||
            result.detail ||
            result.message ||
            "Unable to submit your campaign request. Please try again.",
        );
      }

      setCampaignRequestReference(result.reference || "");
      setCampaignRequestSuccess(
        result.message ||
          "Your campaign request has been submitted successfully.",
      );

      setCampaignRequestForm({
        full_name: "",
        phone_number: "",
        email: "",
        location: "",
        campaign_description: "",
      });
    } catch (err: unknown) {
      setCampaignRequestError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setCampaignRequestLoading(false);
    }
  };

  const shareOrganisation = async () => {
    setShareMessage("");
    setShareError("");
    const shareUrl = window.location.href;
    const shareData = {
      title: organisation?.name || "Organisation",
      text: `Check out ${organisation?.name || "this organisation"} on Tippified Crowdfunding.`,
      url: shareUrl,
    };
    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareMessage("Organisation link copied successfully.");
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setShareError("Unable to share or copy the organisation link.");
    }
  };

  const formatAmount = (amount: string, currency: string) => {
    const value = Number(amount);
    if (!Number.isFinite(value)) return `${currency} 0`;
    try {
      return new Intl.NumberFormat("en", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(value);
    } catch {
      return `${currency} ${value.toLocaleString()}`;
    }
  };

  const getProgress = (raised: string, target: string) => {
    const raisedAmount = Number(raised);
    const targetAmount = Number(target);
    if (
      !Number.isFinite(raisedAmount) ||
      !Number.isFinite(targetAmount) ||
      targetAmount <= 0
    )
      return 0;
    return Math.min((raisedAmount / targetAmount) * 100, 100);
  };

  const formatLifetimeAmount = (amount: string) => {
    const value = Number(amount);
    if (!Number.isFinite(value)) return "₦0";
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#faf9fc] px-4 py-8 sm:px-5">
        <div className="mx-auto max-w-6xl animate-pulse space-y-4">
          <div className="h-52 rounded-[28px] bg-purple-100 sm:h-64" />
          <div className="h-44 rounded-3x1 bg-purple-50" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-40 rounded-3x1 bg-purple-50" />
            <div className="h-40 rounded-3x1 bg-purple-50" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf9fc] px-5">
        <motion.div {...fadeUp} className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-purple-100 text-purple-700">
            <FiFlag size={24} />
          </div>
          <h1 className="mt-5 font-[Bricolage_Grotesque] text-2xl font-black tracking-tight text-zinc-950">
            Organisation unavailable
          </h1>
          <p className="mt-2 text-base text-zinc-500">
            {error || "We couldn't find this organisation."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-12 items-center rounded-xl bg-purple-700 px-6 text-base font-bold text-white"
          >
            Go home
          </Link>
        </motion.div>
      </main>
    );
  }

  const { organisation, campaigns } = data;
  const memberSince = new Date(organisation.created_at).getFullYear();

  const stats = [
    {
      icon: FiTrendingUp,
      value: formatLifetimeAmount(organisation.lifetime_total_raised),
      label: "All-time raised",
    },
    {
      icon: FiLayers,
      value: String(organisation.number_of_campaigns),
      label: "Campaigns",
    },
    {
      icon: FiAward,
      value: String(organisation.achieved_campaigns ?? 0),
      label: "Achieved",
    },
    {
      icon: FiThumbsUp,
      value: String(approvalCount),
      label: "Approvals",
    },
  ];

  return (
    <main className="min-h-screen bg-[#faf9fc] pb-20">
      {/* COVER */}
      <section className="relative">
        <div className="relative h-52 overflow-hidden bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8] sm:h-72">
          {organisation.cover_image_url && (
            <Image
              src={organisation.cover_image_url}
              alt={`${organisation.name} cover`}
              fill
              priority
              unoptimized
              className="object-cover"
              sizes="100vw"
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-[#190d2e]/80 via-[#190d2e]/10 to-transparent" />
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-5">
        {/* HEADER CARD */}
        <motion.section
          {...fadeUp}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative -mt-14 overflow-hidden rounded-3x1 border border-purple-100 bg-white p-5 shadow-[0_18px_50px_rgba(75,33,133,0.12)] sm:-mt-16 sm:p-7"
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              {/* Logo + identity */}
              <div className="flex min-w-0 items-start gap-4">
                <motion.div
                  whileHover={{ scale: 1.04, rotate: -1 }}
                  whileTap={{ scale: 0.96 }}
                  className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-purple-50 ring-1 ring-purple-100 sm:h-24 sm:w-24"
                >
                  {organisation.logo_url ? (
                    <Image
                      src={organisation.logo_url}
                      alt={`${organisation.name} logo`}
                      fill
                      unoptimized
                      className="object-contain p-2"
                      sizes="96px"
                    />
                  ) : (
                    <span className="font-[Fredoka] text-4xl font-bold text-purple-700">
                      {organisation.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </motion.div>

                <div className="min-w-0 pt-0.5">
                  {/* CAC — ATOP */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {organisation.cac_number && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-800 ring-1 ring-purple-100">
                        <FiShield size={12} />
                        CAC: {organisation.cac_number}
                      </span>
                    )}

                    {organisation.has_verified_badge && <ProCrestBadge />}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="mt-2 font-[Bricolage_Grotesque] text-[26px] font-black leading-[1.1] tracking-tight text-zinc-950 sm:text-[36px]">
                      {organisation.name}
                    </h1>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-zinc-500">
                    {(organisation.city || organisation.country) && (
                      <span className="flex items-center gap-1.5">
                        <FiMapPin size={14} className="text-purple-700" />
                        {[organisation.city, organisation.country]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5">
                      <FiCalendar size={14} className="text-purple-700" />
                      Member since {memberSince}
                    </span>
                  </div>
                </div>
              </div>

              {/* SHARE + REPORT — ALWAYS VISIBLE */}
              <div className="flex shrink-0 items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  whileHover={{ scale: 1.03 }}
                  onClick={shareOrganisation}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-purple-700 px-4 text-base font-bold text-white shadow-[0_10px_24px_rgba(109,40,217,0.3)]"
                >
                  <FiShare2 size={16} />
                  Share
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  whileHover={{ scale: 1.03 }}
                  onClick={() => {
                    setShowReportForm((current) => !current);
                    setReportError("");
                    setReportMessage("");
                  }}
                  aria-expanded={showReportForm}
                  className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-base font-bold transition ${
                    showReportForm
                      ? "border-purple-700 bg-purple-50 text-purple-800"
                      : "border-purple-100 bg-white text-purple-700"
                  }`}
                >
                  <FiFlag size={16} />
                  Report
                </motion.button>
              </div>
            </div>

            {(shareMessage || shareError) && (
              <p
                role="status"
                className="rounded-xl bg-purple-50 px-3 py-2 text-base font-medium text-purple-800"
              >
                {shareMessage || shareError}
              </p>
            )}

            {/* STATS — related data together */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.08 * i,
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                  }}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-purple-700 shadow-sm">
                    <stat.icon size={17} />
                  </div>
                  <p className="mt-3 font-[Bricolage_Grotesque] text-[19px] font-black leading-none text-zinc-950 sm:text-[21px]">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 text-[12px] font-bold text-zinc-500">
                    {stat.label}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* REPORT FORM — expands, buttons stay visible above */}
            <AnimatePresence>
              {showReportForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ type: "spring", stiffness: 220, damping: 26 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-4 sm:p-5">
                    <div className="flex items-center gap-2">
                      <FiFlag size={17} className="text-purple-700" />
                      <h3 className="font-[Bricolage_Grotesque] text-[17px] font-black text-zinc-950">
                        Report this organisation
                      </h3>
                    </div>
                    <p className="mt-1.5 text-base leading-6 text-zinc-500">
                      Tell us why you believe this organisation should be
                      reviewed. Our team will assess your report.
                    </p>
                    <div className="mt-4 space-y-4">
                      <div>
                        <label
                          htmlFor="report-email"
                          className="mb-1.5 block text-base font-bold text-zinc-900"
                        >
                          Your email (optional)
                        </label>
                        <input
                          id="report-email"
                          type="email"
                          value={reportEmail}
                          onChange={(e) => setReportEmail(e.target.value)}
                          placeholder="Enter your email address"
                          disabled={reportLoading}
                          className="w-full rounded-xl border border-purple-100 bg-white px-4 py-3 text-base text-zinc-900 outline-none focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="report-reason"
                          className="mb-1.5 block text-base font-bold text-zinc-900"
                        >
                          Reason for reporting
                        </label>
                        <select
                          id="report-reason"
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                          disabled={reportLoading}
                          className="w-full rounded-xl border border-purple-100 bg-white px-4 py-3 text-base text-zinc-900 outline-none focus:border-purple-500"
                        >
                          <option value="">Select a reason</option>
                          <option value="fraud">Fraud or scam</option>
                          <option value="misleading">
                            Misleading information
                          </option>
                          <option value="impersonation">Impersonation</option>
                          <option value="suspicious">
                            Suspicious activity
                          </option>
                          <option value="inappropriate">
                            Inappropriate content
                          </option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="report-description"
                          className="mb-1.5 block text-base font-bold text-zinc-900"
                        >
                          Describe the issue
                        </label>
                        <textarea
                          id="report-description"
                          value={reportDescription}
                          onChange={(e) => setReportDescription(e.target.value)}
                          placeholder="Please explain why you are reporting this organisation..."
                          rows={5}
                          maxLength={5000}
                          disabled={reportLoading}
                          className="w-full resize-y rounded-xl border border-purple-100 bg-white px-4 py-3 text-base leading-6 text-zinc-900 outline-none focus:border-purple-500"
                        />
                        <p className="mt-1 text-right text-[12px] text-zinc-400">
                          {reportDescription.length}/5000
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => void submitOrganisationReport()}
                          disabled={reportLoading}
                          className="h-12 rounded-xl bg-purple-700 px-6 text-base font-bold text-white disabled:opacity-60"
                        >
                          {reportLoading ? "Submitting..." : "Submit report"}
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => {
                            setShowReportForm(false);
                            setReportError("");
                          }}
                          disabled={reportLoading}
                          className="h-12 rounded-xl border border-purple-100 bg-white px-5 text-base font-bold text-zinc-700 disabled:opacity-60"
                        >
                          Cancel
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        {reportMessage && (
          <motion.div
            {...fadeUp}
            role="status"
            className="mt-4 rounded-2xl border border-purple-100 bg-purple-50 px-5 py-4 text-base font-medium text-purple-900"
          >
            {reportMessage}
          </motion.div>
        )}
        {reportError && (
          <motion.div
            {...fadeUp}
            role="alert"
            className="mt-4 rounded-2xl border border-purple-200 bg-purple-50 px-5 py-4 text-base font-medium text-purple-900"
          >
            {reportError}
          </motion.div>
        )}

        {/* APPROVALS — count + form together */}
        <motion.section
          {...fadeUp}
          transition={{ delay: 0.05, duration: 0.4 }}
          className="mt-5 overflow-hidden rounded-3x1 border border-purple-100 bg-white p-5 shadow-[0_8px_30px_rgba(109,40,217,0.06)] sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.16em] text-purple-700">
                <FiThumbsUp size={14} />
                Community trust
              </p>
              <h2 className="mt-2 font-[Bricolage_Grotesque] text-[22px] font-black tracking-tight text-zinc-950">
                Approve {organisation.name}
              </h2>
              <p className="mt-1.5 max-w-xl text-base leading-6 text-zinc-500">
                When you approve this organisation, you trust and believe in it.
                This help build the organisation&apos;s credibility.
              </p>
            </div>
            {/* Just number + icon, no explanation */}
            <div className="flex items-center gap-2.5 rounded-2xl bg-purple-50 px-4 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-purple-700 shadow-sm">
                <FiThumbsUp size={19} />
              </span>
              <span className="font-[Bricolage_Grotesque] text-[26px] font-black leading-none text-zinc-950">
                {approvalCount}
              </span>
              <span className="text-[13px] font-bold text-zinc-500">
                {approvalCount === 1 ? "approval" : "approvals"}
              </span>
            </div>
          </div>

          <div className="mt-5 border-t border-purple-50 pt-5">
            {approvalStep === "email" ? (
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <FiMail
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-purple-700"
                  />
                  <input
                    type="email"
                    value={approvalEmail}
                    onChange={(e) => setApprovalEmail(e.target.value)}
                    placeholder="Enter your contribution email"
                    disabled={approvalLoading}
                    className="h-13 w-full rounded-xl border border-purple-100 bg-purple-50/40 py-3 pl-11 pr-4 text-base text-zinc-900 outline-none transition focus:border-purple-500"
                  />
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => void requestApprovalOtp()}
                  disabled={approvalLoading}
                  className="h-13 shrink-0 rounded-xl bg-purple-700 px-6 text-base font-bold text-white disabled:opacity-60"
                >
                  {approvalLoading ? "Sending..." : "Send verification code"}
                </motion.button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-base text-zinc-500">
                  Enter the six-digit code sent to{" "}
                  <span className="font-bold text-zinc-950">
                    {approvalEmail}
                  </span>
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={approvalOtp}
                  onChange={(e) =>
                    setApprovalOtp(
                      e.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                  placeholder="Enter six-digit code"
                  disabled={approvalLoading}
                  className="h-13 w-full rounded-xl border border-purple-100 bg-purple-50/40 px-4 py-3 text-base tracking-[0.3em] text-zinc-950 outline-none focus:border-purple-500 sm:max-w-xs"
                />
                <div className="flex flex-wrap gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => void verifyApprovalOtp()}
                    disabled={approvalLoading || approvalOtp.length !== 6}
                    className="h-12 rounded-xl bg-purple-700 px-6 text-base font-bold text-white disabled:opacity-60"
                  >
                    {approvalLoading ? "Verifying..." : "Verify and approve"}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setApprovalStep("email");
                      setApprovalOtp("");
                      setApprovalError("");
                      setApprovalMessage("");
                    }}
                    disabled={approvalLoading}
                    className="h-12 rounded-xl border border-purple-100 px-5 text-base font-bold text-purple-700 disabled:opacity-60"
                  >
                    Change email
                  </motion.button>
                </div>
              </div>
            )}
            {approvalMessage && (
              <p
                role="status"
                className="mt-4 text-base font-medium text-purple-800"
              >
                {approvalMessage}
              </p>
            )}
            {approvalError && (
              <p
                role="alert"
                className="mt-4 text-base font-medium text-purple-800"
              >
                {approvalError}
              </p>
            )}
          </div>
        </motion.section>

        {/* ABOUT */}
        {organisation.about && (
          <motion.section
            {...fadeUp}
            transition={{ delay: 0.08, duration: 0.4 }}
            className="mt-5 rounded-3x1 border border-purple-100 bg-white p-5 shadow-[0_8px_30px_rgba(109,40,217,0.06)] sm:p-7"
          >
            <h2 className="flex items-center gap-2 font-[Bricolage_Grotesque] text-[20px] font-black tracking-tight text-zinc-950">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                <FiInfo size={17} />
              </span>
              About {organisation.name}
            </h2>
            <p className="mt-4 whitespace-pre-line text-base leading-7 text-zinc-600">
              {organisation.about}
            </p>
          </motion.section>
        )}

        {/* CAMPAIGNS */}
        <section className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.16em] text-purple-700">
                <FiLayers size={14} />
                Making a difference
              </p>
              <h2 className="mt-2 font-[Bricolage_Grotesque] text-[24px] font-black tracking-tight text-zinc-950 sm:text-[28px]">
                Campaigns by {organisation.name}
              </h2>
              <p className="mt-1.5 text-base text-zinc-500">
                Explore the causes this organisation is raising funds for.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-4 py-2 text-[12px] font-extrabold text-purple-800">
              <FiUsers size={13} />
              {campaigns.length === 1 ? "campaign" : "campaigns"}
            </span>
          </div>

          {campaigns.length === 0 ? (
            <motion.div
              {...fadeUp}
              className="rounded-3x1 border border-dashed border-purple-200 bg-white px-6 py-16 text-center"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-purple-50 text-purple-700">
                <FiHeart size={24} />
              </div>
              <h3 className="mt-4 font-[Bricolage_Grotesque] text-[20px] font-black text-zinc-950">
                No public campaigns yet
              </h3>
              <p className="mt-1.5 text-base text-zinc-500">
                This organisation has not published any campaigns yet.
              </p>
            </motion.div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {campaigns.map((campaign, index) => {
                const progress = getProgress(
                  campaign.total_raised,
                  campaign.target_amount,
                );
                return (
                  <motion.article
                    key={campaign.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: Math.min(index * 0.06, 0.3),
                      type: "spring",
                      stiffness: 240,
                      damping: 22,
                    }}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.98 }}
                    className="group overflow-hidden rounded-3x1 border border-purple-100 bg-white shadow-[0_8px_30px_rgba(109,40,217,0.06)]"
                  >
                    <Link href={`/campaign/${campaign.slug}`} className="block">
                      <div className="relative h-48 overflow-hidden bg-purple-50 sm:h-52">
                        {campaign.banner_url ? (
                          <Image
                            src={campaign.banner_url}
                            alt={campaign.name}
                            fill
                            unoptimized
                            className="object-cover transition duration-500 group-hover:scale-105"
                            sizes="(max-width: 768px) 100vw, 33vw"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-purple-50 text-purple-300">
                            <FiHeart size={36} />
                          </div>
                        )}
                        {campaign.category && (
                          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-extrabold text-purple-800 shadow-sm">
                            {campaign.category}
                          </span>
                        )}
                      </div>
                      <div className="p-5">
                        <h3 className="line-clamp-2 min-h-12 font-[Bricolage_Grotesque] text-[18px] font-black leading-snug tracking-tight text-zinc-950 transition group-hover:text-purple-700">
                          {campaign.name}
                        </h3>
                        {campaign.location && (
                          <p className="mt-1.5 flex items-center gap-1.5 truncate text-[13px] font-medium text-zinc-500">
                            <FiMapPin
                              size={13}
                              className="shrink-0 text-purple-700"
                            />
                            {campaign.location}
                          </p>
                        )}
                        <p className="mt-2.5 line-clamp-3 text-base leading-6 text-zinc-500">
                          {campaign.about}
                        </p>
                        <div className="mt-4">
                          <div className="mb-2 flex items-center justify-between gap-3 text-[13px]">
                            <span className="font-black text-zinc-950">
                              {formatAmount(
                                campaign.total_raised,
                                campaign.currency,
                              )}{" "}
                              <span className="font-semibold text-zinc-400">
                                raised
                              </span>
                            </span>
                            <span className="font-extrabold text-purple-700">
                              {Math.round(progress)}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-purple-100">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${progress}%` }}
                              transition={{
                                duration: 0.9,
                                ease: [0.22, 1, 0.36, 1],
                                delay: 0.15,
                              }}
                              className="h-full rounded-full bg-linear-to-r from-purple-700 to-purple-400"
                            />
                          </div>
                          <p className="mt-2.5 text-[13px] text-zinc-400">
                            Target:{" "}
                            <span className="font-bold text-zinc-700">
                              {formatAmount(
                                campaign.target_amount,
                                campaign.currency,
                              )}
                            </span>
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-purple-50 pt-4">
                          <span className="text-base font-extrabold text-purple-700">
                            View campaign
                          </span>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-700 text-white transition group-hover:bg-purple-800">
                            <FiArrowUpRight size={16} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* ORGANISATION CONTACT DETAILS */}
        <motion.section
          {...fadeUp}
          className="mt-10 flex flex-col items-center gap-4"
        >
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-zinc-400">
            Contact {organisation.name}
          </p>

          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
            <a
              href={`mailto:${organisation.email}`}
              className="flex items-center gap-2 text-sm font-semibold text-zinc-600 transition-colors hover:text-purple-700"
            >
              <FiMail className="text-purple-600" size={17} />
              <span>{organisation.email}</span>
            </a>

            {organisation.phone_number?.trim() ? (
              <a
                href={`tel:${organisation.phone_number}`}
                className="flex items-center gap-2 text-sm font-semibold text-zinc-600 transition-colors hover:text-purple-700"
              >
                <FiPhone className="text-purple-600" size={17} />
                <span>{organisation.phone_number}</span>
              </a>
            ) : (
              <span className="flex items-center gap-2 text-sm font-medium text-zinc-400">
                <FiPhone size={17} />
                Phone number not provided
              </span>
            )}
          </div>
        </motion.section>

        {/* REQUEST A CAMPAIGN */}
        <motion.section {...fadeUp} className="mt-6 flex justify-center">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setCampaignRequestError("");
              setCampaignRequestSuccess("");
              setCampaignRequestReference("");
              setShowCampaignRequest(true);
            }}
            className="inline-flex h-13 items-center justify-center gap-2.5 rounded-2xl bg-purple-700 px-7 text-base font-extrabold text-white shadow-[0_12px_30px_rgba(109,40,217,0.25)] transition hover:bg-purple-800"
          >
            <FiSend size={18} />
            Request a Campaign
            <FiArrowUpRight size={17} />
          </motion.button>
        </motion.section>

        {/* CAMPAIGN REQUEST MODAL */}
        <AnimatePresence>
          {showCampaignRequest && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!campaignRequestLoading) {
                  setShowCampaignRequest(false);
                }
              }}
              className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-[#160b29]/70 px-4 py-6 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, y: 25, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                onClick={(e) => e.stopPropagation()}
                className="relative my-auto w-full max-w-xl overflow-hidden rounded-[26px] bg-white shadow-2xl"
              >
                {/* MODAL HEADER */}
                <div className="relative overflow-hidden bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8] px-6 py-7 sm:px-8">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />

                  <button
                    type="button"
                    onClick={() => setShowCampaignRequest(false)}
                    disabled={campaignRequestLoading}
                    aria-label="Close modal"
                    className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 disabled:opacity-50"
                  >
                    ×
                  </button>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white">
                    <FiFileText size={23} />
                  </div>

                  <h2 className="mt-4 font-[Bricolage_Grotesque] text-2xl font-black text-white sm:text-[28px]">
                    Request a Campaign
                  </h2>

                  <p className="mt-2 max-w-md text-sm leading-6 text-purple-100">
                    Would you like {organisation.name} to help organise a
                    fundraising campaign for your cause? Tell us about your
                    proposal.
                  </p>
                </div>

                <div className="max-h-[65vh] overflow-y-auto px-5 py-6 sm:px-8">
                  {campaignRequestSuccess ? (
                    <div className="py-5 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <FiAward size={30} />
                      </div>

                      <h3 className="mt-5 font-[Bricolage_Grotesque] text-2xl font-black text-zinc-950">
                        Request submitted!
                      </h3>

                      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-zinc-500">
                        {campaignRequestSuccess}
                      </p>

                      <div className="mt-6 rounded-2xl border border-purple-100 bg-purple-50 p-5">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-purple-700">
                          Your request reference
                        </p>

                        <p className="mt-3 break-all font-[Bricolage_Grotesque] text-2xl font-black tracking-wider text-zinc-950">
                          {campaignRequestReference}
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(
                              campaignRequestReference,
                            );
                          }}
                          className="mt-3 text-sm font-bold text-purple-700 hover:text-purple-900"
                        >
                          Copy reference
                        </button>
                      </div>

                      <p className="mt-5 text-sm leading-6 text-zinc-500">
                        Please keep this reference number. The organisation will
                        review your proposal and notify you by email when a
                        decision has been made.
                      </p>

                      <button
                        type="button"
                        onClick={() => setShowCampaignRequest(false)}
                        className="mt-7 h-12 w-full rounded-xl bg-purple-700 text-sm font-extrabold text-white transition hover:bg-purple-800"
                      >
                        Done
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="mb-6">
                        <h3 className="font-[Bricolage_Grotesque] text-lg font-black text-zinc-950">
                          Your information
                        </h3>
                        <p className="mt-1 text-sm text-zinc-500">
                          Please provide accurate contact details so the
                          organisation can reach you.
                        </p>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void submitCampaignRequest();
                        }}
                        className="space-y-4"
                      >
                        <div>
                          <label
                            htmlFor="campaign-request-name"
                            className="mb-1.5 block text-sm font-bold text-zinc-800"
                          >
                            Full name
                          </label>
                          <input
                            id="campaign-request-name"
                            type="text"
                            required
                            minLength={3}
                            autoComplete="name"
                            value={campaignRequestForm.full_name}
                            onChange={(e) =>
                              setCampaignRequestForm((current) => ({
                                ...current,
                                full_name: e.target.value,
                              }))
                            }
                            placeholder="Enter your first name and surname"
                            disabled={campaignRequestLoading}
                            className="h-12 w-full rounded-xl border border-purple-100 bg-purple-50/30 px-4 text-base text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-purple-500 focus:bg-white"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="campaign-request-phone"
                            className="mb-1.5 block text-sm font-bold text-zinc-800"
                          >
                            Working telephone number
                          </label>
                          <input
                            id="campaign-request-phone"
                            type="tel"
                            required
                            minLength={7}
                            maxLength={30}
                            autoComplete="tel"
                            value={campaignRequestForm.phone_number}
                            onChange={(e) =>
                              setCampaignRequestForm((current) => ({
                                ...current,
                                phone_number: e.target.value,
                              }))
                            }
                            placeholder="Enter your telephone number"
                            disabled={campaignRequestLoading}
                            className="h-12 w-full rounded-xl border border-purple-100 bg-purple-50/30 px-4 text-base text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-purple-500 focus:bg-white"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="campaign-request-email"
                            className="mb-1.5 block text-sm font-bold text-zinc-800"
                          >
                            Email address
                          </label>
                          <input
                            id="campaign-request-email"
                            type="email"
                            required
                            autoComplete="email"
                            value={campaignRequestForm.email}
                            onChange={(e) =>
                              setCampaignRequestForm((current) => ({
                                ...current,
                                email: e.target.value,
                              }))
                            }
                            placeholder="Enter your email address"
                            disabled={campaignRequestLoading}
                            className="h-12 w-full rounded-xl border border-purple-100 bg-purple-50/30 px-4 text-base text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-purple-500 focus:bg-white"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="campaign-request-location"
                            className="mb-1.5 block text-sm font-bold text-zinc-800"
                          >
                            Your location
                          </label>
                          <input
                            id="campaign-request-location"
                            type="text"
                            required
                            autoComplete="address-level2"
                            value={campaignRequestForm.location}
                            onChange={(e) =>
                              setCampaignRequestForm((current) => ({
                                ...current,
                                location: e.target.value,
                              }))
                            }
                            placeholder="City, State, Country"
                            disabled={campaignRequestLoading}
                            className="h-12 w-full rounded-xl border border-purple-100 bg-purple-50/30 px-4 text-base text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-purple-500 focus:bg-white"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="campaign-request-description"
                            className="mb-1.5 block text-sm font-bold text-zinc-800"
                          >
                            Describe your proposed campaign
                          </label>
                          <textarea
                            id="campaign-request-description"
                            required
                            minLength={20}
                            maxLength={5000}
                            rows={5}
                            value={campaignRequestForm.campaign_description}
                            onChange={(e) =>
                              setCampaignRequestForm((current) => ({
                                ...current,
                                campaign_description: e.target.value,
                              }))
                            }
                            placeholder="Tell the organisation about the cause, who needs support, why funds are needed and how the funds will help..."
                            disabled={campaignRequestLoading}
                            className="w-full resize-y rounded-xl border border-purple-100 bg-purple-50/30 px-4 py-3 text-base leading-6 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-purple-500 focus:bg-white"
                          />
                          <p className="mt-1 text-right text-xs text-zinc-400">
                            {campaignRequestForm.campaign_description.length}
                            /5000
                          </p>
                        </div>

                        {campaignRequestError && (
                          <div
                            role="alert"
                            className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                          >
                            {campaignRequestError}
                          </div>
                        )}

                        <div className="rounded-xl bg-purple-50 px-4 py-3">
                          <p className="text-xs leading-5 text-purple-800">
                            Submitting this form does not automatically create a
                            fundraising campaign. {organisation.name} will
                            review your proposal and contact you by email with
                            its decision.
                          </p>
                        </div>

                        <button
                          type="submit"
                          disabled={campaignRequestLoading}
                          className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 text-sm font-extrabold text-white shadow-lg shadow-purple-200 transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {campaignRequestLoading
                            ? "Submitting your request..."
                            : "Submit campaign request"}
                          {!campaignRequestLoading && (
                            <FiArrowUpRight size={17} />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowCampaignRequest(false)}
                          disabled={campaignRequestLoading}
                          className="h-11 w-full rounded-xl border border-purple-100 text-sm font-bold text-zinc-600 transition hover:bg-purple-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ORGANISATION SOCIAL LINKS */}
        {[
          {
            url: organisation.instagram_url,
            icon: FaInstagram,
            label: "Instagram",
            color: "hover:bg-pink-50 hover:text-pink-600",
          },
          {
            url: organisation.twitter_url,
            icon: FaXTwitter,
            label: "X",
            color: "hover:bg-zinc-100 hover:text-zinc-900",
          },
          {
            url: organisation.facebook_url,
            icon: FaFacebookF,
            label: "Facebook",
            color: "hover:bg-blue-50 hover:text-blue-600",
          },
          {
            url: organisation.tiktok_url,
            icon: FaTiktok,
            label: "TikTok",
            color: "hover:bg-zinc-100 hover:text-zinc-900",
          },
          {
            url: organisation.youtube_url,
            icon: FaYoutube,
            label: "YouTube",
            color: "hover:bg-red-50 hover:text-red-600",
          },
        ].filter((social) => social.url?.trim()).length > 0 && (
          <motion.section
            {...fadeUp}
            className="mt-12 flex flex-col items-center"
          >
            <p className="mb-5 text-xs font-extrabold uppercase tracking-[0.18em] text-zinc-400">
              Connect with {organisation.name}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              {[
                {
                  url: organisation.instagram_url,
                  icon: FaInstagram,
                  label: "Instagram",
                  color: "hover:bg-pink-50 hover:text-pink-600",
                },
                {
                  url: organisation.twitter_url,
                  icon: FaXTwitter,
                  label: "X",
                  color: "hover:bg-zinc-100 hover:text-zinc-900",
                },
                {
                  url: organisation.facebook_url,
                  icon: FaFacebookF,
                  label: "Facebook",
                  color: "hover:bg-blue-50 hover:text-blue-600",
                },
                {
                  url: organisation.tiktok_url,
                  icon: FaTiktok,
                  label: "TikTok",
                  color: "hover:bg-zinc-100 hover:text-zinc-900",
                },
                {
                  url: organisation.youtube_url,
                  icon: FaYoutube,
                  label: "YouTube",
                  color: "hover:bg-red-50 hover:text-red-600",
                },
              ]
                .filter((social) => social.url?.trim())
                .map((social, index) => (
                  <motion.a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${organisation.name} on ${social.label}`}
                    title={social.label}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{
                      opacity: 1,
                      y: [0, -7, 0],
                    }}
                    transition={{
                      opacity: { duration: 0.4, delay: index * 0.08 },
                      y: {
                        duration: 1.8,
                        repeat: Infinity,
                        repeatDelay: 1.2,
                        ease: "easeInOut",
                        delay: index * 0.2,
                      },
                    }}
                    whileHover={{ scale: 1.15, y: -5 }}
                    whileTap={{ scale: 0.92 }}
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-100 bg-white text-purple-700 shadow-[0_5px_18px_rgba(109,40,217,0.08)] transition-colors ${social.color}`}
                  >
                    <social.icon size={21} />
                  </motion.a>
                ))}
            </div>
          </motion.section>
        )}

        <div className="mt-14 border-t border-purple-100 pt-6 text-center">
          <p className="text-base text-zinc-400">
            Powered by{" "}
            <Link href="/" className="font-extrabold text-purple-700">
              Tippified
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
