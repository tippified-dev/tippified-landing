"use client";

import CampaignActivity from "@/app/components/crowdfunding/CampaignActivity";
import CampaignComments from "@/app/components/crowdfunding/CampaignComments";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiExternalLink,
  FiFileText,
  FiMapPin,
  FiMessageCircle,
  FiPause,
  FiPhone,
  FiPlay,
  FiSend,
  FiShield,
  FiTarget,
  FiTrash2,
  FiUsers,
} from "react-icons/fi";
import { bricolage, fredoka } from "../../font";

const API_BASE_URL = "https://api.tippified.com";

interface CampaignImage {
  id: number;
  image_url: string | null;
  caption: string;
  display_order: number;
  created_at: string;
}

interface CampaignDocument {
  id: number;
  title: string;
  document_type: string;
  description: string;
  document_url: string | null;
  is_verified: boolean;
  created_at: string;
}

interface CampaignAnnouncement {
  id: number;
  message: string;
  created_at: string;
  updated_at: string;
}

interface CampaignAnnouncementResponse {
  announcement: CampaignAnnouncement | null;
}

interface Beneficiary {
  id: number;
  beneficiary_type: string;
  beneficiary_name: string;
  account_label: string;
  country: string;
  currency: string;
  bank_name: string;
  account_name: string;
  masked_account_number: string | null;
  verification_status: string;
  is_default: boolean;
}

type PlacementType = "featured" | "urgent" | "critical";

interface CampaignPlacementResponse {
  success: boolean;
  placement?: {
    id: number;
    campaign_id: number;
    placement_type: PlacementType;
    status: string;
    rejection_reason: string | null;
    starts_at: string | null;
    expires_at: string | null;
    cooldown_until: string | null;
  };
  message?: string;
}

interface PayoutAllocation {
  id: number;
  allocation_percentage: string;
  display_order: number;
  beneficiary: Beneficiary;
}

interface PayoutArrangement {
  id: number;
  version: number;
  status: string;
  is_active: boolean;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  allocations: PayoutAllocation[];
}

interface CampaignDetails {
  id: number;
  name: string;
  slug: string;
  view_count: number;
  unique_view_count: number;
  about: string;
  category: {
    id: number;
    name: string;
    slug: string;
    description: string;
  } | null;
  location: string;
  fundraising: {
    target_amount: string;
    total_raised: string;
    currency: string;
    progress_percentage: number;
    disbursement_mode: string;
  };
  banner_url: string | null;
  gallery: CampaignImage[];
  contact: { phone: string; address: string };
  dates: {
    start_date: string | null;
    end_date: string | null;
    submitted_at: string | null;
    published_at: string | null;
    created_at: string;
    updated_at: string;
  };
  status: {
    value: string;
    label: string;
    reviewed_at: string | null;
    rejection_reason: string | null;
  };
  documents: CampaignDocument[];
  payout_arrangements: PayoutArrangement[];
  allow_public_sharing: boolean;
  is_featured: boolean;
  is_paused: boolean;
  paused_at: string | null;
  is_deleted: boolean;
  is_expired: boolean;
}

interface CampaignDetailsResponse {
  success: boolean;
  subscription_active: boolean;
  campaign: CampaignDetails;
  message?: string;
}

function formatAmount(amount: string, currency: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${currency} ${amount}`;
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(date: string | null): string {
  if (!date) return "Not available";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Not available";
  return parsedDate.toLocaleDateString("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatLabel(value: string): string {
  if (!value) return "Not provided";
  const cleaned = value.replace(/_/g, " ").trim();
  if (!cleaned) return "Not provided";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function InformationRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <span className="shrink-0 text-[13px] font-medium text-zinc-500">
        {label}
      </span>
      <span className="wrap-break-words text-right text-[14px] font-semibold leading-5 text-zinc-900">
        {value || "Not provided"}
      </span>
    </div>
  );
}

function SectionCard({
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[20px] border border-purple-100 bg-white p-5 shadow-[0_8px_30px_rgba(109,40,217,0.06)] sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
          <Icon size={18} />
        </div>
        <div className="min-w-0">
          <h2
            className={`${fredoka.className} text-[17px] font-bold leading-6 text-zinc-900`}
          >
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[13px] leading-5 text-zinc-500">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Notice({
  tone = "purple",
  children,
}: {
  tone?: "purple" | "neutral";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[13px] leading-5 ${
        tone === "purple"
          ? "border-purple-100 bg-purple-50/60 text-purple-900"
          : "border-zinc-200 bg-zinc-50 text-zinc-700"
      }`}
    >
      {children}
    </div>
  );
}

export default function CampaignDetailsPage() {
  const params = useParams<{ campaignId: string }>();
  const campaignId = params.campaignId;
  const router = useRouter();

  const [campaignActionLoading, setCampaignActionLoading] = useState<
    "pause" | "resume" | "delete" | null
  >(null);
  const [campaignActionError, setCampaignActionError] = useState("");
  const [campaignActionSuccess, setCampaignActionSuccess] = useState("");
  const [renewalLoading, setRenewalLoading] = useState(false);
  const [renewalError, setRenewalError] = useState("");
  const [renewalSuccess, setRenewalSuccess] = useState("");
  const [campaign, setCampaign] = useState<CampaignDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [urlCopied, setUrlCopied] = useState(false);
  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [announcement, setAnnouncement] = useState<CampaignAnnouncement | null>(
    null,
  );
  const [placementRequestLoading, setPlacementRequestLoading] = useState<
    Record<PlacementType, boolean>
  >({ featured: false, urgent: false, critical: false });
  const [placementRequestError, setPlacementRequestError] = useState("");
  const [placementRequestSuccess, setPlacementRequestSuccess] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementLoading, setAnnouncementLoading] = useState(false);
  const [announcementSaving, setAnnouncementSaving] = useState(false);
  const [announcementError, setAnnouncementError] = useState("");
  const [announcementSuccess, setAnnouncementSuccess] = useState("");
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  useEffect(() => {
    if (!campaignId) return;
    async function fetchCampaign() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/`,
          { method: "GET", credentials: "include", cache: "no-store" },
        );
        const data = (await response.json()) as CampaignDetailsResponse;
        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to retrieve campaign details.",
          );
        }
        setCampaign(data.campaign);
        setSubscriptionActive(data.subscription_active);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading this campaign.",
        );
      } finally {
        setLoading(false);
      }
    }
    void fetchCampaign();
  }, [campaignId]);

  useEffect(() => {
    if (!campaignId) return;
    const controller = new AbortController();
    async function fetchAnnouncement() {
      try {
        setAnnouncementLoading(true);
        setAnnouncementError("");
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/announcement/`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );
        const data = (await response.json()) as CampaignAnnouncementResponse;
        if (!response.ok)
          throw new Error("Unable to load campaign announcement.");
        setAnnouncement(data.announcement);
        setAnnouncementMessage(data.announcement?.message ?? "");
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setAnnouncementError(
          err instanceof Error
            ? err.message
            : "Unable to load campaign announcement.",
        );
      } finally {
        if (!controller.signal.aborted) setAnnouncementLoading(false);
      }
    }
    void fetchAnnouncement();
    return () => controller.abort();
  }, [campaignId]);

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
      const csrfData = (await csrfResponse.json()) as { csrfToken?: unknown };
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

  const handleCampaignPause = async (action: "pause" | "resume") => {
    if (!campaign) return;
    try {
      setCampaignActionLoading(action);
      setCampaignActionError("");
      setCampaignActionSuccess("");
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );
      const csrfData = (await csrfResponse.json()) as { csrfToken?: unknown };
      if (!csrfResponse.ok || typeof csrfData.csrfToken !== "string") {
        throw new Error("Unable to obtain CSRF protection token.");
      }
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/campaigns/pause/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({ campaign_id: campaign.id, action }),
        },
      );
      const data = (await response.json()) as {
        success: boolean;
        detail?: string;
        campaign?: { id: number; is_paused: boolean; paused_at: string | null };
      };
      if (!response.ok || !data.success || !data.campaign) {
        throw new Error(data.detail || "Unable to update campaign status.");
      }
      setCampaign((current) =>
        current
          ? {
              ...current,
              is_paused: data.campaign!.is_paused,
              paused_at: data.campaign!.paused_at,
            }
          : current,
      );
      setCampaignActionSuccess(
        data.detail ||
          (action === "pause"
            ? "Campaign paused successfully."
            : "Campaign resumed successfully."),
      );
    } catch (err: unknown) {
      setCampaignActionError(
        err instanceof Error
          ? err.message
          : "Unable to update campaign status.",
      );
    } finally {
      setCampaignActionLoading(null);
    }
  };

  const handleCampaignDelete = async () => {
    if (!campaign) return;
    try {
      setCampaignActionLoading("delete");
      setCampaignActionError("");
      setCampaignActionSuccess("");
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );
      const csrfData = (await csrfResponse.json()) as { csrfToken?: unknown };
      if (!csrfResponse.ok || typeof csrfData.csrfToken !== "string") {
        throw new Error("Unable to obtain CSRF protection token.");
      }
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/campaigns/delete/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({ campaign_id: campaign.id }),
        },
      );
      const data = (await response.json()) as {
        success: boolean;
        detail?: string;
      };
      if (!response.ok || !data.success) {
        throw new Error(data.detail || "Unable to delete campaign.");
      }
      setShowDeleteConfirmation(false);
      router.push("/my-campaigns");
    } catch (err: unknown) {
      setCampaignActionError(
        err instanceof Error ? err.message : "Unable to delete campaign.",
      );
    } finally {
      setCampaignActionLoading(null);
    }
  };

  const handleCampaignRenewal = async () => {
    if (!campaign) return;
    try {
      setRenewalLoading(true);
      setRenewalError("");
      setRenewalSuccess("");
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );
      const csrfData = (await csrfResponse.json()) as { csrfToken?: unknown };
      if (!csrfResponse.ok || typeof csrfData.csrfToken !== "string") {
        throw new Error("Unable to obtain CSRF protection token.");
      }
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/campaigns/renew/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({ campaign_id: campaign.id }),
        },
      );
      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        detail?: string;
        campaign?: {
          id: number;
          start_date: string | null;
          end_date: string;
          is_paused: boolean;
        };
      };
      if (!response.ok || !data.success || !data.campaign) {
        throw new Error(data.detail || "Unable to renew this campaign.");
      }
      setCampaign((current) =>
        current
          ? {
              ...current,
              is_expired: false,
              dates: {
                ...current.dates,
                start_date: data.campaign!.start_date,
                end_date: data.campaign!.end_date,
              },
            }
          : current,
      );
      setRenewalSuccess(
        data.message ||
          "Campaign successfully renewed for another three months.",
      );
    } catch (err: unknown) {
      setRenewalError(
        err instanceof Error
          ? err.message
          : "Something went wrong while renewing the campaign.",
      );
    } finally {
      setRenewalLoading(false);
    }
  };

  const handlePlacementRequest = async (placementType: PlacementType) => {
    if (!campaignId || !campaign) return;
    try {
      setPlacementRequestLoading((current) => ({
        ...current,
        [placementType]: true,
      }));
      setPlacementRequestError("");
      setPlacementRequestSuccess("");
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );
      const csrfData = (await csrfResponse.json()) as { csrfToken?: unknown };
      if (!csrfResponse.ok || typeof csrfData.csrfToken !== "string") {
        throw new Error("Unable to obtain CSRF protection token.");
      }
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/campaigns/placement-request/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({
            campaign_id: campaign.id,
            placement_type: placementType,
          }),
        },
      );
      const data = (await response.json()) as CampaignPlacementResponse;
      if (!response.ok || !data.success || !data.placement) {
        throw new Error(
          data.message || "Unable to submit your placement request.",
        );
      }
      const placement = data.placement;
      const status = formatLabel(placement.status);
      if (placement.status === "rejected") {
        setPlacementRequestError(
          `${status}. ${
            placement.rejection_reason ||
            data.message ||
            "Your campaign does not currently qualify for this placement."
          }`,
        );
        return;
      }
      const expiryMessage = placement.expires_at
        ? ` Placement expires on ${formatDate(placement.expires_at)}.`
        : "";
      setPlacementRequestSuccess(
        `${data.message || `Your ${placementType} placement request was processed.`} Status: ${status}.${expiryMessage}`,
      );
    } catch (err: unknown) {
      setPlacementRequestError(
        err instanceof Error
          ? err.message
          : "Something went wrong while submitting your request.",
      );
    } finally {
      setPlacementRequestLoading((current) => ({
        ...current,
        [placementType]: false,
      }));
    }
  };

  if (loading) {
    return (
      <main
        className={`${bricolage.className} min-h-screen bg-white px-4 py-6 pb-22 sm:px-6`}
      >
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="h-4 w-32 animate-pulse rounded-full bg-purple-100" />
          <div className="h-8 w-3/4 animate-pulse rounded-full bg-purple-100" />
          <div className="h-52 animate-pulse rounded-[20px] bg-purple-50 sm:h-72" />
          <div className="h-44 animate-pulse rounded-[20px] bg-purple-50" />
          <div className="h-44 animate-pulse rounded-[20px] bg-purple-50" />
        </div>
      </main>
    );
  }

  if (error || !campaign) {
    return (
      <main
        className={`${bricolage.className} min-h-screen bg-white px-4 py-14 pb-22`}
      >
        <div className="mx-auto max-w-md rounded-[20px] border border-purple-100 bg-white p-6 text-center shadow-[0_8px_30px_rgba(109,40,217,0.06)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-700">
            <FiAlertCircle size={24} />
          </div>
          <h1
            className={`${fredoka.className} mt-4 text-[22px] font-bold text-zinc-900`}
          >
            Unable to load campaign
          </h1>
          <p className="mt-2 text-[14px] leading-6 text-zinc-500">
            {error || "Campaign not found."}
          </p>
          <Link
            href="/my-campaigns"
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-purple-700 px-6 text-[14px] font-bold text-white"
          >
            <FiArrowLeft size={16} />
            Back to my campaigns
          </Link>
        </div>
      </main>
    );
  }

  const fundraising = campaign.fundraising;
  const publicCampaignUrl = `https://tippified.com/campaign/${campaign.slug}`;
  const progress = Math.min(
    100,
    Math.max(0, fundraising.progress_percentage || 0),
  );
  const activeArrangement = campaign.payout_arrangements.find(
    (arrangement) => arrangement.is_active,
  );
  const isLive = campaign.status.value === "active";
  const isApproved = campaign.status.value === "approved";

  return (
    <main
      className={`${bricolage.className} min-h-screen bg-white px-4 py-5 pb-22 sm:px-6 lg:px-8`}
    >
      <div className="mx-auto max-w-6xl">
        <Link
          href="/my-campaigns"
          className="mb-5 inline-flex items-center gap-2 text-[14px] font-semibold text-zinc-600"
        >
          <FiArrowLeft size={16} />
          Back to my campaigns
        </Link>

        {/* HERO — banner + title + fundraising in one card */}
        <section className="overflow-hidden rounded-[20px] border border-purple-100 bg-white shadow-[0_8px_30px_rgba(109,40,217,0.06)]">
          {campaign.banner_url ? (
            <div className="relative h-48 w-full sm:h-72">
              <Image
                src={campaign.banner_url}
                alt={campaign.name}
                fill
                priority
                sizes="(max-width: 640px) 100vw, 1200px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-purple-950/70 via-purple-950/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-bold text-purple-800">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      campaign.is_paused ? "bg-zinc-400" : "bg-purple-600"
                    }`}
                  />
                  {campaign.is_paused ? "PAUSED" : campaign.status.label}
                </span>
                <span className="rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-bold text-zinc-900">
                  {progress.toFixed(1)}% funded
                </span>
              </div>
            </div>
          ) : (
            <div className="flex h-36 flex-col items-center justify-center bg-purple-50/60 px-4 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-purple-700">
                <FiTarget size={20} />
              </div>
              <p className="mt-2 text-[14px] font-semibold text-zinc-900">
                No banner image
              </p>
              <p className="text-[13px] text-zinc-500">
                Add a banner to make your campaign stand out.
              </p>
            </div>
          )}

          <div className="p-5 sm:p-6">
            <h1
              className={`${fredoka.className} text-[26px] font-bold leading-[1.15] tracking-tight text-zinc-900 sm:text-[32px]`}
            >
              {campaign.name}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-[14px] text-zinc-500">
              <FiMapPin size={15} className="shrink-0 text-purple-700" />
              {campaign.location || "Location not specified"}
              <span className="text-zinc-300">•</span>
              <span className="font-medium text-zinc-700">
                tippified-funding-{campaign.id}
              </span>
            </p>

            {/* Fundraising — compact */}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="min-w-0 overflow-hidden rounded-2xl bg-purple-50/70 p-3">
                <p className="text-[11px] font-semibold text-zinc-500">
                  Raised
                </p>
                <p
                  className={`${fredoka.className} mt-1 text-[15px] font-bold leading-none break-all text-purple-700 sm:p-4 sm:text-[24px]`}
                >
                  {formatAmount(fundraising.total_raised, fundraising.currency)}
                </p>
              </div>
              <div className="min-w-0 overflow-hidden rounded-2xl border border-purple-100 p-3">
                <p className="text-[11px] font-semibold text-zinc-500">
                  Target
                </p>
                <p
                  className={`${fredoka.className} mt-1 text-[15px] font-bold leading-none break-all text-zinc-900 sm:p-4 sm:text-[24px]`}
                >
                  {formatAmount(
                    fundraising.target_amount,
                    fundraising.currency,
                  )}
                </p>
              </div>
            </div>
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-[13px]">
                <span className="font-medium text-zinc-600">
                  {formatLabel(fundraising.disbursement_mode)}
                </span>
                <span className="font-bold text-purple-700">
                  {progress.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-purple-100">
                <div
                  className="h-full rounded-full bg-purple-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Live / Approved — same logic, one clean block */}
            {(isLive || isApproved) && campaign.slug && (
              <div className="mt-5 rounded-2xl border border-purple-100 bg-purple-50/40 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-purple-700 shadow-sm">
                    <FiCheckCircle size={18} />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`${fredoka.className} text-[16px] font-bold text-zinc-900`}
                    >
                      {isLive
                        ? "Your campaign is live!"
                        : "Your campaign is approved!"}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-5 text-zinc-600">
                      {isLive
                        ? "Share your link with supporters and start receiving contributions."
                        : "Activate your subscription to make it live and start receiving contributions."}
                    </p>
                  </div>
                </div>
                {isLive && (
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <a
                      href={publicCampaignUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-3 text-[13px] font-semibold text-purple-700"
                    >
                      <span className="truncate">{publicCampaignUrl}</span>
                      <FiExternalLink size={15} className="shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            publicCampaignUrl,
                          );
                          setUrlCopied(true);
                          setTimeout(() => setUrlCopied(false), 2500);
                        } catch {
                          setUrlCopied(false);
                        }
                      }}
                      className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 text-[13px] font-bold text-white"
                    >
                      <FiCopy size={15} />
                      {urlCopied ? "Copied!" : "Copy link"}
                    </button>
                  </div>
                )}
                {isLive && (
                  <a
                    href={publicCampaignUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex h-11 items-center gap-2 text-[13px] font-bold text-purple-700"
                  >
                    View live campaign <FiExternalLink size={15} />
                  </a>
                )}
                {isApproved && !subscriptionActive && (
                  <Link
                    href={`/crowdfunding/checkout/${campaign.id}`}
                    className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 text-[14px] font-bold text-white sm:w-auto"
                  >
                    Activate this campaign <FiExternalLink size={15} />
                  </Link>
                )}
              </div>
            )}

            {campaign.status.value === "rejected" &&
              campaign.status.rejection_reason && (
                <Notice tone="neutral">
                  <FiAlertCircle className="mt-0.5 shrink-0" size={16} />
                  <span>
                    <strong className="font-bold">Review feedback: </strong>
                    {campaign.status.rejection_reason}
                  </span>
                </Notice>
              )}

            {campaign.is_expired && !campaign.is_deleted && (
              <div className="mt-4 rounded-2xl border border-purple-100 p-4">
                <p
                  className={`${fredoka.className} text-[15px] font-bold text-zinc-900`}
                >
                  Campaign expired
                </p>
                <p className="mt-1 text-[13px] leading-5 text-zinc-500">
                  Your fundraising period has ended. Renew for another three
                  months.
                </p>
                {renewalError && (
                  <p className="mt-2 text-[13px] text-zinc-700">
                    {renewalError}
                  </p>
                )}
                {renewalSuccess && (
                  <p className="mt-2 text-[13px] font-medium text-purple-700">
                    {renewalSuccess}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleCampaignRenewal}
                  disabled={renewalLoading}
                  className="mt-3 inline-flex h-11 items-center rounded-xl bg-purple-700 px-5 text-[13px] font-bold text-white disabled:opacity-50"
                >
                  {renewalLoading ? "Renewing..." : "Renew campaign"}
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Visibility */}
            {isLive && (
              <SectionCard
                title="Campaign visibility"
                subtitle="Request additional exposure."
                icon={FiTarget}
              >
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "featured", label: "Featured" },
                      { key: "urgent", label: "Urgent" },
                      { key: "critical", label: "Critical" },
                    ] as { key: PlacementType; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handlePlacementRequest(item.key)}
                      disabled={placementRequestLoading[item.key]}
                      className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-white px-2 text-[13px] font-bold text-purple-800 transition hover:bg-purple-50 disabled:opacity-50"
                    >
                      {placementRequestLoading[item.key] ? (
                        <FiClock className="animate-spin" size={14} />
                      ) : (
                        <FiCheckCircle size={14} />
                      )}
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[12px] leading-5 text-zinc-500">
                  Featured increases visibility. Urgent highlights approaching
                  deadlines, Critical highlights immediate needs. Only one
                  placement can be active per campaign.
                </p>
                {placementRequestError && (
                  <div className="mt-3">
                    <Notice tone="neutral">
                      <FiAlertCircle className="mt-0.5 shrink-0" size={16} />
                      <p>{placementRequestError}</p>
                    </Notice>
                  </div>
                )}
                {placementRequestSuccess && (
                  <div className="mt-3">
                    <Notice>
                      <FiCheckCircle className="mt-0.5 shrink-0" size={16} />
                      <p>{placementRequestSuccess}</p>
                    </Notice>
                  </div>
                )}
              </SectionCard>
            )}

            {/* Announcement */}
            <SectionCard
              title="Campaign announcement"
              subtitle="Share updates with supporters. Appears on your public page."
              icon={FiMessageCircle}
            >
              <form onSubmit={handleSaveAnnouncement}>
                <textarea
                  id="campaign-announcement"
                  value={announcementMessage}
                  onChange={(event) => {
                    setAnnouncementMessage(event.target.value);
                    setAnnouncementError("");
                    setAnnouncementSuccess("");
                  }}
                  placeholder="Write an update for your supporters..."
                  maxLength={500}
                  rows={3}
                  disabled={announcementLoading || announcementSaving}
                  className="w-full resize-y rounded-xl border border-purple-100 bg-white px-4 py-3 text-base leading-6 text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-purple-400 focus:ring-4 focus:ring-purple-100 disabled:opacity-60"
                />
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-[12px] text-zinc-400">
                    {announcement
                      ? "Published announcement"
                      : "No announcement yet"}
                  </p>
                  <p className="text-[12px] font-medium text-zinc-400">
                    {announcementMessage.length}/500
                  </p>
                </div>
                {announcementError && (
                  <div className="mt-3">
                    <Notice tone="neutral">
                      <FiAlertCircle className="mt-0.5 shrink-0" size={16} />
                      <p>{announcementError}</p>
                    </Notice>
                  </div>
                )}
                {announcementSuccess && (
                  <div className="mt-3">
                    <Notice>
                      <FiCheckCircle className="mt-0.5 shrink-0" size={16} />
                      <p>{announcementSuccess}</p>
                    </Notice>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={
                    announcementLoading ||
                    announcementSaving ||
                    !announcementMessage.trim()
                  }
                  className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 text-[14px] font-bold text-white disabled:opacity-50 sm:w-auto"
                >
                  <FiSend size={15} />
                  {announcementSaving
                    ? "Publishing..."
                    : announcement
                      ? "Update announcement"
                      : "Publish announcement"}
                </button>
              </form>
            </SectionCard>

            <CampaignActivity
              campaignId={campaign.id}
              campaignSlug={campaign.slug}
              viewCount={campaign.view_count}
              uniqueViewCount={campaign.unique_view_count}
            />
            <CampaignComments
              campaignId={campaign.id}
              campaignSlug={campaign.slug}
            />

            {/* About */}
            <SectionCard
              title="About this campaign"
              subtitle="The story behind your cause"
              icon={FiFileText}
            >
              <p className="whitespace-pre-wrap text-[14px] leading-7 text-zinc-600">
                {campaign.about || "No campaign description provided."}
              </p>
              {campaign.category && (
                <div className="mt-4 divide-y divide-purple-50 border-t border-purple-50">
                  <InformationRow
                    label="Category"
                    value={campaign.category.name}
                  />
                  {campaign.category.description && (
                    <InformationRow
                      label="Category description"
                      value={campaign.category.description}
                    />
                  )}
                </div>
              )}
            </SectionCard>

            {/* Gallery */}
            {campaign.gallery.length > 0 && (
              <SectionCard
                title="Campaign gallery"
                subtitle={`${campaign.gallery.length} photo${campaign.gallery.length === 1 ? "" : "s"}`}
                icon={FiTarget}
              >
                <div className="grid grid-cols-2 gap-3">
                  {campaign.gallery.map((image) => (
                    <div
                      key={image.id}
                      className="overflow-hidden rounded-2xl border border-purple-100"
                    >
                      {image.image_url ? (
                        <div className="relative h-40 w-full sm:h-48">
                          <Image
                            src={image.image_url}
                            alt={image.caption || campaign.name}
                            fill
                            sizes="(max-width: 640px) 50vw, 33vw"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center bg-purple-50 text-[13px] text-zinc-500">
                          Image unavailable
                        </div>
                      )}
                      {image.caption && (
                        <p className="px-3 py-2.5 text-[13px] leading-5 text-zinc-600">
                          {image.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Documents */}
            <SectionCard
              title="Supporting documents"
              subtitle="Proof and paperwork"
              icon={FiFileText}
            >
              {campaign.documents.length === 0 ? (
                <div className="rounded-2xl bg-purple-50/60 px-4 py-8 text-center">
                  <p className="text-[14px] font-semibold text-zinc-900">
                    No supporting documents yet
                  </p>
                  <p className="mt-1 text-[13px] text-zinc-500">
                    No documents have been uploaded.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {campaign.documents.map((document) => (
                    <div
                      key={document.id}
                      className="rounded-2xl border border-purple-100 p-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                          <FiFileText size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3
                            className={`${fredoka.className} text-[15px] font-bold leading-5 text-zinc-900`}
                          >
                            {document.title}
                          </h3>
                          <p className="mt-0.5 text-[13px] text-zinc-500">
                            {formatLabel(document.document_type)} •{" "}
                            {document.is_verified
                              ? "Verified"
                              : "Not yet verified"}
                          </p>
                          {document.description && (
                            <p className="mt-1.5 text-[13px] leading-5 text-zinc-600">
                              {document.description}
                            </p>
                          )}
                        </div>
                      </div>
                      {document.document_url && (
                        <a
                          href={document.document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl border border-purple-700 px-4 text-[13px] font-bold text-purple-700"
                        >
                          View document <FiExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            {/* Payouts */}
            <SectionCard
              title="Payouts & beneficiaries"
              subtitle="Where raised funds will go"
              icon={FiUsers}
            >
              {!campaign.payout_arrangements.length ? (
                <div className="rounded-2xl bg-purple-50/60 px-4 py-8 text-center">
                  <p className="text-[14px] font-semibold text-zinc-900">
                    No payout arrangements yet
                  </p>
                  <p className="mt-1 text-[13px] text-zinc-500">
                    No payout arrangements have been added.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {campaign.payout_arrangements.map((arrangement) => (
                    <div
                      key={arrangement.id}
                      className="rounded-2xl border border-purple-100 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3
                          className={`${fredoka.className} text-[15px] font-bold text-zinc-900`}
                        >
                          Version {arrangement.version}
                        </h3>
                        <span className="rounded-full bg-purple-50 px-3 py-1 text-[12px] font-bold text-purple-800">
                          {formatLabel(arrangement.status)}
                          {arrangement.is_active ? " • Active" : ""}
                        </span>
                      </div>
                      {arrangement.rejection_reason && (
                        <p className="mt-3 rounded-xl bg-purple-50 px-3 py-2.5 text-[13px] leading-5 text-zinc-700">
                          {arrangement.rejection_reason}
                        </p>
                      )}
                      <div className="mt-3 space-y-3">
                        {arrangement.allocations.map((allocation) => {
                          const beneficiary = allocation.beneficiary;
                          return (
                            <div
                              key={allocation.id}
                              className="rounded-2xl bg-purple-50/50 p-4"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <h4
                                  className={`${fredoka.className} text-[14px] font-bold text-zinc-900`}
                                >
                                  {beneficiary.beneficiary_name}
                                </h4>
                                <span className="rounded-full bg-purple-700 px-3 py-1 text-[12px] font-bold text-white">
                                  {allocation.allocation_percentage}%
                                </span>
                              </div>
                              <div className="mt-1 divide-y divide-purple-100/70">
                                <InformationRow
                                  label="Account label"
                                  value={beneficiary.account_label}
                                />
                                <InformationRow
                                  label="Bank"
                                  value={beneficiary.bank_name}
                                />
                                <InformationRow
                                  label="Account name"
                                  value={beneficiary.account_name}
                                />
                                <InformationRow
                                  label="Account number"
                                  value={
                                    beneficiary.masked_account_number ||
                                    "Not available"
                                  }
                                />
                                <InformationRow
                                  label="Currency"
                                  value={beneficiary.currency}
                                />
                                <InformationRow
                                  label="Verification"
                                  value={formatLabel(
                                    beneficiary.verification_status,
                                  )}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          {/* SIDEBAR — compact, same content */}
          <aside className="space-y-4">
            <SectionCard title="Key dates" icon={FiCalendar}>
              <div className="divide-y divide-purple-50">
                <InformationRow
                  label="Starts"
                  value={formatDate(campaign.dates.start_date)}
                />
                <InformationRow
                  label="Ends"
                  value={formatDate(campaign.dates.end_date)}
                />
                <InformationRow
                  label="Created"
                  value={formatDate(campaign.dates.created_at)}
                />
                <InformationRow
                  label="Submitted"
                  value={formatDate(campaign.dates.submitted_at)}
                />
                <InformationRow
                  label="Published"
                  value={formatDate(campaign.dates.published_at)}
                />
                <InformationRow
                  label="Last reviewed"
                  value={formatDate(campaign.status.reviewed_at)}
                />
              </div>
            </SectionCard>

            <SectionCard title="Contact" icon={FiPhone}>
              <div className="divide-y divide-purple-50">
                <InformationRow label="Phone" value={campaign.contact.phone} />
                <InformationRow
                  label="Address"
                  value={campaign.contact.address}
                />
              </div>
            </SectionCard>

            <SectionCard title="Campaign settings" icon={FiShield}>
              <div className="divide-y divide-purple-50">
                <InformationRow
                  label="Public sharing"
                  value={campaign.allow_public_sharing ? "Enabled" : "Disabled"}
                />
                <InformationRow
                  label="Featured"
                  value={campaign.is_featured ? "Yes" : "No"}
                />
                <InformationRow
                  label="Category"
                  value={campaign.category?.name || "Not specified"}
                />
                <InformationRow label="Status" value={campaign.status.label} />
              </div>
            </SectionCard>

            {activeArrangement && (
              <SectionCard
                title="Active payout"
                subtitle={`Version ${activeArrangement.version} • ${activeArrangement.allocations.length} beneficiary${activeArrangement.allocations.length === 1 ? "" : "ies"}`}
                icon={FiCheckCircle}
              >
                <p className="text-[13px] leading-5 text-zinc-600">
                  This campaign currently has an active payout arrangement.
                </p>
              </SectionCard>
            )}

            {/* Manage — Red Zone rebuilt in purple/neutral */}
            <section className="rounded-[20px] border border-purple-100 bg-white p-5 shadow-[0_8px_30px_rgba(109,40,217,0.06)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                  <FiTrash2 size={17} />
                </div>
                <h3
                  className={`${fredoka.className} text-[16px] font-bold text-zinc-900`}
                >
                  Manage campaign
                </h3>
              </div>
              <p className="mt-3 text-[13px] leading-5 text-zinc-500">
                Manage availability or permanently remove this campaign from
                public view.
              </p>
              {campaign.is_paused && (
                <div className="mt-3">
                  <Notice tone="neutral">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
                    <p className="text-[12px] font-semibold">
                      Campaign paused — contributions are disabled.
                    </p>
                  </Notice>
                </div>
              )}
              {(campaign.status.value === "active" || campaign.is_paused) && (
                <button
                  type="button"
                  onClick={() =>
                    handleCampaignPause(campaign.is_paused ? "resume" : "pause")
                  }
                  disabled={campaignActionLoading !== null}
                  className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 text-[13px] font-bold text-white disabled:opacity-50"
                >
                  {campaignActionLoading === "pause" ||
                  campaignActionLoading === "resume" ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : campaign.is_paused ? (
                    <FiPlay size={15} />
                  ) : (
                    <FiPause size={15} />
                  )}
                  {campaignActionLoading === "pause"
                    ? "Pausing..."
                    : campaignActionLoading === "resume"
                      ? "Resuming..."
                      : campaign.is_paused
                        ? "Resume contributions"
                        : "Pause contributions"}
                </button>
              )}
              {campaignActionError && (
                <p className="mt-3 text-[13px] text-zinc-700">
                  {campaignActionError}
                </p>
              )}
              {campaignActionSuccess && (
                <p className="mt-3 text-[13px] font-medium text-purple-700">
                  {campaignActionSuccess}
                </p>
              )}
              <div className="my-4 border-t border-purple-50" />
              <p className="text-[12px] leading-5 text-zinc-500">
                Deleting removes it from public view. Contributions and
                financial records will remain preserved.
              </p>
              <button
                type="button"
                onClick={() => setShowDeleteConfirmation(true)}
                disabled={campaignActionLoading !== null}
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 text-[13px] font-bold text-zinc-900 disabled:opacity-50"
              >
                <FiTrash2 size={15} />
                Delete campaign
              </button>
            </section>
          </aside>
        </div>

        <div className="mt-6">
          <Link
            href="/my-campaigns"
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-purple-700 px-5 text-[14px] font-bold text-purple-700"
          >
            <FiArrowLeft size={16} />
            Back to my campaigns
          </Link>
        </div>
      </div>

      {showDeleteConfirmation && (
        <div className="fixed inset-0 z-100 flex items-end justify-center bg-purple-950/40 px-4 pb-22 backdrop-blur-sm sm:items-center sm:pb-4">
          <div className="w-full max-w-md rounded-[20px] border border-purple-100 bg-white p-5 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
              <FiTrash2 size={19} />
            </div>
            <h2
              className={`${fredoka.className} mt-4 text-[19px] font-bold text-zinc-900`}
            >
              Delete campaign?
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-zinc-500">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-zinc-900">
                {campaign.name}
              </span>
              ? It will be removed from public view.
            </p>
            <div className="mt-4 rounded-xl bg-purple-50 px-3 py-2.5">
              <p className="text-[12px] leading-5 text-purple-900">
                This action cannot be undone. Contributions and financial
                records will be preserved.
              </p>
            </div>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowDeleteConfirmation(false)}
                disabled={campaignActionLoading === "delete"}
                className="h-12 rounded-xl border border-zinc-200 px-5 text-[14px] font-semibold text-zinc-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCampaignDelete}
                disabled={campaignActionLoading === "delete"}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 text-[14px] font-bold text-white disabled:opacity-60"
              >
                {campaignActionLoading === "delete" ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <FiTrash2 size={15} />
                    Delete campaign
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
