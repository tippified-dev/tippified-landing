"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FiShare2 } from "react-icons/fi";

const API_BASE_URL = "https://api.tippified.com";

interface Organisation {
  name: string;
  slug: string;
  about: string;
  city: string;
  cac_number: string;
  achieved_campaigns: number;
  country: string;
  logo_url: string | null;
  cover_image_url: string | null;
  number_of_campaigns: number;
  lifetime_total_raised: string;
  approval_count: number;
  created_at: string;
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
            headers: {
              Accept: "application/json",
            },
          },
        );

        const result: unknown = await response.json();

        if (!response.ok) {
          throw new Error("Organisation not found.");
        }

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

        if (!parsed.success) {
          throw new Error("Unable to load this organisation.");
        }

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
        if (!controller.signal.aborted) {
          setLoading(false);
        }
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
          body: JSON.stringify({
            email: approvalEmail.trim().toLowerCase(),
          }),
        },
      );

      const result = (await response.json()) as {
        detail?: string;
      };

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to send your verification code.",
        );
      }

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

      if (!response.ok) {
        throw new Error(result.detail || "Unable to verify your approval.");
      }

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
        const errorMessage =
          result.detail ||
          "Unable to submit your report. Please check your information and try again.";

        throw new Error(errorMessage);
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
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }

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
    ) {
      return 0;
    }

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
      <main className="min-h-screen bg-[#F8F7FC] px-5 py-24">
        <div className="mx-auto max-w-5xl animate-pulse space-y-6">
          <div className="h-64 rounded-3xl bg-purple-100" />
          <div className="h-10 w-1/3 rounded-xl bg-purple-100" />
          <div className="h-32 rounded-3xl bg-purple-100" />
          <div className="grid gap-6 md:grid-cols-2">
            <div className="h-72 rounded-3xl bg-purple-100" />
            <div className="h-72 rounded-3xl bg-purple-100" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-3xl text-purple-700">
            !
          </div>
          <h1 className="text-2xl font-bold text-[#190D2E]">
            Organisation unavailable
          </h1>
          <p className="mt-3 text-sm text-gray-500">
            {error || "We couldn't find this organisation."}
          </p>
          <Link
            href="/"
            className="mt-7 inline-flex rounded-xl bg-purple-700 px-6 py-3 font-semibold text-white transition hover:bg-purple-800"
          >
            Go home
          </Link>
        </div>
      </main>
    );
  }

  const { organisation, campaigns } = data;
  const memberSince = new Date(organisation.created_at).getFullYear();

  return (
    <main className="min-h-screen bg-[#F8F7FC] pb-20">
      {/* COVER IMAGE */}
      <section className="relative">
        <div className="relative h-64 overflow-hidden bg-linear-to-br from-[#32145C] via-[#6D28D9] to-[#A78BFA] md:h-80">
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
          <div className="absolute inset-0 bg-linear-to-t from-[#190D2E]/70 via-transparent to-black/10" />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5">
        {/* ORGANISATION HEADER */}
        <section className="relative -mt-16 rounded-3xl border border-purple-100 bg-white p-6 shadow-[0_15px_50px_rgba(50,20,92,0.08)] md:p-9">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-white bg-purple-50 shadow-lg">
              {organisation.logo_url ? (
                <Image
                  src={organisation.logo_url}
                  alt={`${organisation.name} logo`}
                  fill
                  unoptimized
                  className="object-contain p-2"
                  sizes="112px"
                />
              ) : (
                <span className="text-4xl font-bold text-purple-700">
                  {organisation.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-600">
                Organisation
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#190D2E] md:text-4xl">
                {organisation.name}
              </h1>
              {(organisation.city || organisation.country) && (
                <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                  <span aria-hidden="true">⌖</span>
                  {[organisation.city, organisation.country]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              )}
              <p className="mt-2 text-sm font-medium text-gray-500">
                Member since: {memberSince}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl bg-purple-50 px-5 py-4">
                <p className="text-xl font-extrabold text-purple-700">
                  {formatLifetimeAmount(organisation.lifetime_total_raised)}
                </p>
                <p className="mt-1 text-xs font-medium text-gray-500">
                  All-time raised
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <p className="text-xl font-extrabold text-purple-700">
                  Achieved Campaigns
                </p>
                <p className="text-xl font-extrabold text-purple-700">
                  {data?.organisation.achieved_campaigns ?? 0}
                </p>
              </div>

              <div className="rounded-2xl bg-purple-50 px-5 py-4">
                <p className="text-2xl font-extrabold text-purple-700">
                  {organisation.number_of_campaigns}
                </p>
                <p className="mt-1 text-xs font-medium text-gray-500">
                  Public campaigns
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={shareOrganisation}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-purple-600 transition hover:bg-purple-50"
            >
              <FiShare2 />
              Share
            </button>
            {shareMessage && (
              <p className="text-sm text-green-600 mt-2">{shareMessage}</p>
            )}

            {shareError && (
              <p className="text-sm text-red-600 mt-2">{shareError}</p>
            )}
            <button
              type="button"
              onClick={() => {
                setShowReportForm((current) => !current);
                setReportError("");
                setReportMessage("");
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              <span aria-hidden="true">!</span>
              Report
            </button>
          </div>

          {showReportForm && (
            <div className="mt-6 rounded-2xl border border-red-100 bg-red-50/40 p-5 md:p-6">
              <h3 className="text-lg font-bold text-[#190D2E]">
                Report this organisation
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Tell us why you believe this organisation should be reviewed.
                Our team will assess your report.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="report-email"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Your email (optional)
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    value={reportEmail}
                    onChange={(event) => setReportEmail(event.target.value)}
                    placeholder="Enter your email address"
                    disabled={reportLoading}
                    className="w-full rounded-xl border border-purple-100 bg-white px-4 py-3 text-base outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="report-reason"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Reason for reporting
                  </label>
                  <select
                    id="report-reason"
                    value={reportReason}
                    onChange={(event) => setReportReason(event.target.value)}
                    disabled={reportLoading}
                    className="w-full rounded-xl border border-purple-100 bg-white px-4 py-3 text-base outline-none focus:border-purple-500"
                  >
                    <option value="">Select a reason</option>
                    <option value="fraud">Fraud or scam</option>
                    <option value="misleading">Misleading information</option>
                    <option value="impersonation">Impersonation</option>
                    <option value="suspicious">Suspicious activity</option>
                    <option value="inappropriate">Inappropriate content</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="report-description"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Describe the issue
                  </label>
                  <textarea
                    id="report-description"
                    value={reportDescription}
                    onChange={(event) =>
                      setReportDescription(event.target.value)
                    }
                    placeholder="Please explain why you are reporting this organisation..."
                    rows={5}
                    maxLength={5000}
                    disabled={reportLoading}
                    className="w-full resize-y rounded-xl border border-purple-100 bg-white px-4 py-3 text-base leading-6 outline-none focus:border-purple-500"
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {reportDescription.length}/5000
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void submitOrganisationReport()}
                    disabled={reportLoading}
                    className="rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {reportLoading ? "Submitting..." : "Submit report"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowReportForm(false);
                      setReportError("");
                    }}
                    disabled={reportLoading}
                    className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
        {reportMessage && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm font-medium text-green-700"
          >
            {reportMessage}
          </div>
        )}

        {reportError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
          >
            {reportError}
          </div>
        )}

        {/* ORGANISATION APPROVALS */}
        <section className="mt-8 rounded-3xl border border-purple-100 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-600">
                Community trust
              </p>
              <h2 className="mt-2 text-xl font-bold text-[#190D2E]">
                Organisation approvals
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Loyal Tippified contributors can approve this organisation.
              </p>
            </div>

            <div className="rounded-2xl bg-purple-50 px-6 py-4">
              <p className="text-3xl font-extrabold text-purple-700">
                {approvalCount}
              </p>
              <p className="mt-1 text-xs font-medium text-gray-500">
                {approvalCount === 1
                  ? "Person has approved"
                  : "People have approved"}
              </p>
            </div>
          </div>
        </section>

        {/* ABOUT */}
        {organisation.about && (
          <section className="mt-8 rounded-3xl border border-purple-100 bg-white p-6 shadow-sm md:p-8">
            <h2 className="text-xl font-bold text-[#190D2E]">
              About {organisation.name}
            </h2>
            <p className="mt-4 whitespace-pre-line text-[15px] leading-8 text-gray-600">
              {organisation.about}
            </p>
          </section>
        )}
        {data?.organisation.cac_number && (
          <div className="mt-5">
            <p className="text-sm text-gray-500">CAC Registration Number</p>
            <p className="font-semibold text-gray-900">
              {data?.organisation.cac_number}
            </p>
          </div>
        )}

        {/* APPROVE ORGANISATION */}
        <section className="mt-6 rounded-3xl border border-purple-100 bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-bold text-[#190D2E]">
            Approve {organisation.name}
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Have you supported a campaign on Tippified? Verify your contribution
            email to show your approval of this organisation.
          </p>

          {approvalStep === "email" ? (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="email"
                value={approvalEmail}
                onChange={(event) => setApprovalEmail(event.target.value)}
                placeholder="Enter your contribution email"
                disabled={approvalLoading}
                className="min-w-0 flex-1 rounded-xl border border-purple-100 bg-purple-50/40 px-4 py-3 text-base text-[#190D2E] outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />

              <button
                type="button"
                onClick={() => void requestApprovalOtp()}
                disabled={approvalLoading}
                className="rounded-xl bg-purple-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {approvalLoading ? "Sending..." : "Send verification code"}
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <p className="text-sm text-gray-500">
                Enter the six-digit verification code sent to{" "}
                <span className="font-semibold text-[#190D2E]">
                  {approvalEmail}
                </span>
              </p>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={approvalOtp}
                onChange={(event) =>
                  setApprovalOtp(
                    event.target.value.replace(/\D/g, "").slice(0, 6),
                  )
                }
                placeholder="Enter six-digit code"
                disabled={approvalLoading}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/40 px-4 py-3 text-base tracking-[0.3em] text-[#190D2E] outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100 sm:max-w-xs"
              />

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void verifyApprovalOtp()}
                  disabled={approvalLoading || approvalOtp.length !== 6}
                  className="rounded-xl bg-purple-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {approvalLoading ? "Verifying..." : "Verify and approve"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setApprovalStep("email");
                    setApprovalOtp("");
                    setApprovalError("");
                    setApprovalMessage("");
                  }}
                  disabled={approvalLoading}
                  className="rounded-xl border border-purple-200 px-5 py-3 text-sm font-semibold text-purple-700 transition hover:bg-purple-50 disabled:opacity-60"
                >
                  Change email
                </button>
              </div>
            </div>
          )}

          {approvalMessage && (
            <p
              role="status"
              className="mt-4 text-sm font-medium text-green-700"
            >
              {approvalMessage}
            </p>
          )}

          {approvalError && (
            <p role="alert" className="mt-4 text-sm font-medium text-red-600">
              {approvalError}
            </p>
          )}
        </section>

        {/* CAMPAIGNS */}
        <section className="mt-12">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-600">
                Making a difference
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#190D2E] md:text-3xl">
                Campaigns by {organisation.name}
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Explore the causes this organisation is raising funds for.
              </p>
            </div>
            <span className="rounded-full bg-purple-100 px-4 py-2 text-xs font-bold text-purple-700">
              {campaigns.length} campaigns
            </span>
          </div>

          {campaigns.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-purple-200 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-2xl">
                ♡
              </div>
              <h3 className="mt-5 text-xl font-bold text-[#190D2E]">
                No public campaigns yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                This organisation has not published any campaigns yet.
              </p>
            </div>
          ) : (
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {campaigns.map((campaign) => {
                const progress = getProgress(
                  campaign.total_raised,
                  campaign.target_amount,
                );

                return (
                  <article
                    key={campaign.id}
                    className="group overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-[0_8px_30px_rgba(50,20,92,0.05)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(50,20,92,0.12)]"
                  >
                    <Link href={`/campaign/${campaign.slug}`} className="block">
                      <div className="relative h-52 overflow-hidden bg-purple-100">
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
                          <div className="flex h-full items-center justify-center bg-linear-to-br from-purple-100 to-purple-200 text-4xl text-purple-400">
                            ♡
                          </div>
                        )}
                        {campaign.category && (
                          <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-purple-700 shadow-sm">
                            {campaign.category}
                          </span>
                        )}
                      </div>

                      <div className="p-5">
                        <h3 className="line-clamp-2 text-lg font-bold text-[#190D2E] transition group-hover:text-purple-700">
                          {campaign.name}
                        </h3>

                        {campaign.location && (
                          <p className="mt-2 text-xs text-gray-400">
                            {campaign.location}
                          </p>
                        )}

                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-500">
                          {campaign.about}
                        </p>

                        <div className="mt-5">
                          <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                            <span className="font-bold text-[#190D2E]">
                              {formatAmount(
                                campaign.total_raised,
                                campaign.currency,
                              )}{" "}
                              raised
                            </span>
                            <span className="font-semibold text-purple-700">
                              {Math.round(progress)}%
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-purple-100">
                            <div
                              className="h-full rounded-full bg-linear-to-r from-purple-600 to-purple-400 transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <p className="mt-3 text-xs text-gray-400">
                            Target:{" "}
                            <span className="font-semibold text-gray-600">
                              {formatAmount(
                                campaign.target_amount,
                                campaign.currency,
                              )}
                            </span>
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-purple-50 pt-4">
                          <span className="text-sm font-bold text-purple-700">
                            View campaign
                          </span>
                          <span className="text-lg text-purple-700 transition group-hover:translate-x-1">
                            →
                          </span>
                        </div>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <div className="mt-16 border-t border-purple-100 pt-8 text-center">
          <p className="text-sm text-gray-400">
            Powered by{" "}
            <Link
              href="/"
              className="font-bold text-purple-700 hover:text-purple-900"
            >
              Tippified
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
