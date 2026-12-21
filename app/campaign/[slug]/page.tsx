"use client";

import CampaignNotActivePage from "@/app/CampaignNotActivePage";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FiArrowRight,
  FiBookOpen,
  FiBriefcase,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiChevronDown,
  FiExternalLink,
  FiEye,
  FiFileText,
  FiFlag,
  FiImage,
  FiMaximize2,
  FiMessageCircle,
  FiSend,
  FiShield,
  FiTrendingUp,
  FiUsers,
  FiVolume2,
  FiX,
  FiZap,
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

interface CampaignAnnouncement {
  id: number;
  message: string;
  created_at: string;
  updated_at: string;
}

interface CampaignAnnouncementResponse {
  announcement: CampaignAnnouncement | null;
}

interface SupportCelebration {
  id: string;
  donorName: string;
  amount: string;
}

interface CampaignCommentReply {
  id: number;
  name: string;
  message: string;
  created_at: string;
}

interface CampaignActionResponse {
  message?: string;
  error?: string;
  is_following?: boolean;
  total_reports?: number;
}

interface CampaignComment {
  id: number;
  name: string;
  message: string;
  created_at: string;
  replies: CampaignCommentReply[];
}

interface CampaignCommentsResponse {
  success: boolean;
  comments: CampaignComment[];
}

interface CampaignCommentPostResponse {
  success: boolean;
  message: string;
  comment: CampaignComment | CampaignCommentReply;
}

interface CampaignResponse {
  success: boolean;
  campaign: {
    id: number;
    name: string;
    slug: string;
    status: string;
    is_expired: boolean;
    is_paused: boolean;
    view_count: number;
    unique_view_count: number;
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
      slug: string | null;
      logo_url: string | null;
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

interface CampaignViewRecordResponse {
  success: boolean;
  counted: boolean;
  unique: boolean;
  view_count: number;
  unique_view_count: number;
}

function formatCurrency(amount: string | number, currency: string): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return `${currency} 0`;

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString("en-NG")}`;
  }
}

function formatDate(date: string | null): string {
  if (!date) return "Date unavailable";

  const d = new Date(date);

  if (Number.isNaN(d.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function getCampaignCountdown(
  endDate: string | null,
  isExpired: boolean,
): string {
  if (isExpired) return "Expired";

  if (!endDate) return "End date unavailable";

  const endTime = new Date(endDate).getTime();

  if (!Number.isFinite(endTime)) {
    return "End date unavailable";
  }

  const remainingDays = Math.ceil(
    (endTime - Date.now()) / (1000 * 60 * 60 * 24),
  );

  if (remainingDays <= 0) return "Ends today";

  return `Ends in ${remainingDays} ${remainingDays === 1 ? "day" : "days"}`;
}

function formatCommentDate(date: string): string {
  const d = new Date(date);

  if (Number.isNaN(d.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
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
  const [display, setDisplay] = useState(target);
  const prev = useRef(target);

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

      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prev.current = target;
      }
    };

    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
  }, [target]);

  return display;
}

function getApiErrorMessage(data: unknown): string {
  if (!data || typeof data !== "object") {
    return "Something went wrong. Please try again.";
  }

  const response = data as Record<string, unknown>;

  if (typeof response.detail === "string") {
    return response.detail;
  }

  if (typeof response.message === "string") {
    return response.message;
  }

  if (Array.isArray(response.email) && typeof response.email[0] === "string") {
    return response.email[0];
  }

  if (
    response.email &&
    typeof response.email === "object" &&
    "0" in response.email
  ) {
    const emailErrors = response.email as Record<string, unknown>;

    if (typeof emailErrors["0"] === "string") {
      return emailErrors["0"];
    }
  }

  if (Array.isArray(response.non_field_errors)) {
    const firstError = response.non_field_errors[0];

    if (typeof firstError === "string") {
      return firstError;
    }
  }

  if (Array.isArray(response.message)) {
    const firstError = response.message[0];

    if (typeof firstError === "string") {
      return firstError;
    }
  }

  return "Something went wrong. Please check your details and try again.";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getCampaignWebSocketUrl(slug: string): string {
  const encodedSlug = encodeURIComponent(slug);

  return `wss://api.tippified.com/ws/crowdfunding/${encodedSlug}/`;
}

function getCampaignVisitorId(): string {
  const storageKey = "tippified_campaign_visitor_id";
  const existingId = window.localStorage.getItem(storageKey);

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (existingId && uuidPattern.test(existingId)) {
    return existingId;
  }

  const visitorId = window.crypto.randomUUID();

  window.localStorage.setItem(storageKey, visitorId);

  return visitorId;
}

async function recordCampaignView(
  slug: string,
): Promise<CampaignViewRecordResponse | null> {
  try {
    const visitorId = getCampaignVisitorId();

    const response = await fetch(
      `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/view/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          visitor_id: visitorId,
        }),
        keepalive: true,
      },
    );

    if (!response.ok) return null;

    const data = (await response.json()) as CampaignViewRecordResponse;

    if (
      !data.success ||
      typeof data.view_count !== "number" ||
      typeof data.unique_view_count !== "number"
    ) {
      return null;
    }

    return data;
  } catch {
    // Analytics failures must never interrupt campaign browsing.
    return null;
  }
}

export default function PublicCampaignPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [campaign, setCampaign] = useState<CampaignResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [aboutOpen, setAboutOpen] = useState(false);
  const [aboutCollapsed, setAboutCollapsed] = useState(false);

  const [docsOpen, setDocsOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(0);
  const [documentExpanded, setDocumentExpanded] = useState(false);
  const [followModalOpen, setFollowModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const [followEmail, setFollowEmail] = useState("");
  const [reportEmail, setReportEmail] = useState("");
  const [reportReason, setReportReason] = useState("");

  const [followSubmitting, setFollowSubmitting] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const [followMessage, setFollowMessage] = useState("");
  const [reportMessage, setReportMessage] = useState("");

  const [followError, setFollowError] = useState("");
  const [reportError, setReportError] = useState("");

  const [isFollowing, setIsFollowing] = useState(false);

  // Contributors modal
  const [contributorsOpen, setContributorsOpen] = useState(false);
  const [contributorsCollapsed, setContributorsCollapsed] = useState(false);

  // Comments modal
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsCollapsed, setCommentsCollapsed] = useState(false);

  // Campaign comments
  const [comments, setComments] = useState<CampaignComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState("");

  const [commentEmail, setCommentEmail] = useState("");
  const [commentText, setCommentText] = useState("");

  const [replyingTo, setReplyingTo] = useState<number | null>(null);

  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const [bump, setBump] = useState(false);

  const targetRaised = campaign ? Number(campaign.fundraising.total_raised) : 0;

  const animatedRaised = useAnimatedNumber(targetRaised);
  const firstLoad = useRef(true);

  const processedContributionIds = useRef<Set<string>>(new Set());
  const [announcement, setAnnouncement] = useState<CampaignAnnouncement | null>(
    null,
  );

  const [supportCelebration, setSupportCelebration] =
    useState<SupportCelebration | null>(null);

  const supportCelebrationQueue = useRef<SupportCelebration[]>([]);
  const supportCelebrationActive = useRef(false);

  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }

    setBump(true);

    const t = setTimeout(() => setBump(false), 700);

    return () => clearTimeout(t);
  }, [targetRaised]);

  // Fetch campaign
  useEffect(() => {
    const controller = new AbortController();

    const fetchCampaign = async (silent = false) => {
      try {
        if (!silent) {
          setLoading(true);
          setError("");
        }

        const res = await fetch(
          `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        const data = (await res.json()) as CampaignResponse & {
          detail?: string;
        };

        if (!res.ok || !data.success) {
          throw new Error(data.detail || "Unable to load this campaign.");
        }

        setCampaign(data);

        // Record one campaign visit after the initial successful page load.
        // Do not record again during the 12-second background refresh.
        if (!silent) {
          void recordCampaignView(slug).then((viewData) => {
            if (!viewData) return;

            setCampaign((previous) => {
              if (!previous || previous.campaign.slug !== slug) {
                return previous;
              }

              return {
                ...previous,
                campaign: {
                  ...previous.campaign,
                  view_count: viewData.view_count,
                  unique_view_count: viewData.unique_view_count,
                },
              };
            });
          });
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        if (!silent) {
          setError(
            err instanceof Error ? err.message : "Something went wrong.",
          );
        }
      } finally {
        if (!silent && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    if (slug) {
      fetchCampaign(false);

      const interval = setInterval(() => fetchCampaign(true), 12000);

      return () => {
        clearInterval(interval);
        controller.abort();
      };
    }

    return () => controller.abort();
  }, [slug]);

  // Fetch the latest campaign announcement
  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();

    const fetchAnnouncement = async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/crowdfunding/campaigns/${encodeURIComponent(slug)}/announcement/`,
          {
            method: "GET",
            signal: controller.signal,
            cache: "no-store",
          },
        );

        if (!res.ok) {
          throw new Error("Unable to load campaign announcement.");
        }

        const data = (await res.json()) as CampaignAnnouncementResponse;

        setAnnouncement(data.announcement);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error("Unable to load campaign announcement:", err);
      }
    };

    void fetchAnnouncement();

    return () => controller.abort();
  }, [slug]);

  // Fetch campaign comments
  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();

    const fetchComments = async () => {
      try {
        setCommentsLoading(true);
        setCommentsError("");

        const res = await fetch(
          `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/comments/`,
          {
            method: "GET",
            signal: controller.signal,
            cache: "no-store",
          },
        );

        const data = (await res.json()) as CampaignCommentsResponse & {
          detail?: string;
        };

        if (!res.ok || !data.success) {
          throw new Error(data.detail || "Unable to load campaign comments.");
        }

        setComments(data.comments || []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setCommentsError(
          err instanceof Error
            ? err.message
            : "Unable to load campaign comments.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setCommentsLoading(false);
        }
      }
    };

    fetchComments();

    return () => controller.abort();
  }, [slug]);

  // Display each successful contribution celebration.
  useEffect(() => {
    if (!supportCelebration) return;

    const timer = setTimeout(() => {
      const nextCelebration = supportCelebrationQueue.current.shift() || null;

      if (nextCelebration) {
        setSupportCelebration(nextCelebration);
      } else {
        supportCelebrationActive.current = false;
        setSupportCelebration(null);
      }
    }, 3200);

    return () => clearTimeout(timer);
  }, [supportCelebration]);

  // Real-time crowdfunding updates
  useEffect(() => {
    if (!slug) return;

    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectDelay = 1500;
    let disposed = false;

    const connect = () => {
      if (disposed) return;

      socket = new WebSocket(getCampaignWebSocketUrl(slug));

      socket.onopen = () => {
        reconnectDelay = 1500;
      };

      socket.onmessage = (message) => {
        try {
          const parsed: unknown = JSON.parse(message.data);

          if (!isRecord(parsed)) return;

          const event = parsed.event;
          const data = parsed.data;

          if (typeof event !== "string" || !isRecord(data)) return;

          // -----------------------------------------
          // NEW SUCCESSFUL CONTRIBUTION
          // -----------------------------------------
          if (event === "contribution.created") {
            const rawContribution = data.contribution;
            const rawCampaign = data.campaign;

            if (!isRecord(rawContribution) || !isRecord(rawCampaign)) {
              return;
            }

            const contributionId = rawContribution.id;

            if (
              typeof contributionId !== "number" &&
              typeof contributionId !== "string"
            ) {
              return;
            }

            const contributionKey = String(contributionId);

            if (processedContributionIds.current.has(contributionKey)) {
              return;
            }

            processedContributionIds.current.add(contributionKey);

            const donorName =
              typeof rawContribution.donor_name === "string" &&
              rawContribution.donor_name.trim()
                ? rawContribution.donor_name.trim()
                : "Anonymous supporter";

            const contributionCurrency =
              typeof rawCampaign.currency === "string"
                ? rawCampaign.currency
                : String(rawContribution.currency ?? "");

            const celebration: SupportCelebration = {
              id: contributionKey,
              donorName,
              amount: formatCurrency(
                String(rawContribution.amount ?? "0"),
                contributionCurrency,
              ),
            };

            if (supportCelebrationActive.current) {
              supportCelebrationQueue.current.push(celebration);
            } else {
              supportCelebrationActive.current = true;
              setSupportCelebration(celebration);
            }

            const amount = String(rawContribution.amount ?? "0");
            const currency = String(rawContribution.currency ?? "");

            const newContribution: CampaignContribution = {
              id: contributionId,
              donor_name:
                typeof rawContribution.donor_name === "string" &&
                rawContribution.donor_name.trim()
                  ? rawContribution.donor_name
                  : "Anonymous supporter",
              amount,
              currency,
              contributed_at:
                typeof rawContribution.paid_at === "string"
                  ? rawContribution.paid_at
                  : null,
            };

            setCampaign((previous) => {
              if (!previous) return previous;

              const oldRaised = Number(previous.fundraising.total_raised);

              const newRaised =
                typeof rawCampaign.total_raised === "string" ||
                typeof rawCampaign.total_raised === "number"
                  ? Number(rawCampaign.total_raised)
                  : oldRaised + Number(amount);

              const target = Number(previous.fundraising.target_amount);

              const progress = target > 0 ? (newRaised / target) * 100 : 0;

              const contributorCount =
                previous.fundraising.contributor_count + 1;

              const campaignCurrency =
                typeof rawCampaign.currency === "string"
                  ? rawCampaign.currency
                  : previous.fundraising.currency;

              const updatedContribution = {
                ...newContribution,
                currency: campaignCurrency,
              };

              const recentContributions = [
                updatedContribution,
                ...previous.recent_contributions.filter(
                  (item) => String(item.id) !== contributionKey,
                ),
              ].slice(0, 10);

              return {
                ...previous,

                campaign: {
                  ...previous.campaign,
                  total_raised: String(newRaised),
                },

                fundraising: {
                  ...previous.fundraising,
                  total_raised: String(newRaised),
                  progress_percentage: String(progress),
                  contributor_count: contributorCount,
                },

                recent_contributions: recentContributions,
                latest_contribution: updatedContribution,
              };
            });

            return;
          }

          if (event === "announcement.updated") {
            const rawAnnouncement = data.announcement;

            if (!isRecord(rawAnnouncement)) return;

            const id = rawAnnouncement.id;
            const message = rawAnnouncement.message;
            const createdAt = rawAnnouncement.created_at;
            const updatedAt = rawAnnouncement.updated_at;

            if (
              typeof id !== "number" ||
              typeof message !== "string" ||
              typeof createdAt !== "string" ||
              typeof updatedAt !== "string"
            ) {
              return;
            }

            setAnnouncement({
              id,
              message,
              created_at: createdAt,
              updated_at: updatedAt,
            });

            return;
          }

          // -----------------------------------------
          // NEW COMMENT OR REPLY
          // -----------------------------------------
          if (
            event === "comment.created" ||
            event === "comment.reply.created"
          ) {
            const rawComment = data.comment;

            if (!isRecord(rawComment)) return;

            const commentId = rawComment.id;
            const name = rawComment.name;
            const messageText = rawComment.message;
            const createdAt = rawComment.created_at;

            if (
              typeof commentId !== "number" ||
              typeof name !== "string" ||
              typeof messageText !== "string" ||
              typeof createdAt !== "string"
            ) {
              return;
            }

            const parentId =
              typeof data.parent_id === "number" ? data.parent_id : null;

            if (parentId !== null || event === "comment.reply.created") {
              if (parentId === null) return;

              const newReply: CampaignCommentReply = {
                id: commentId,
                name,
                message: messageText,
                created_at: createdAt,
              };

              setComments((previous) =>
                previous.map((comment) => {
                  if (comment.id !== parentId) return comment;

                  const alreadyExists = comment.replies.some(
                    (reply) => reply.id === commentId,
                  );

                  if (alreadyExists) return comment;

                  return {
                    ...comment,
                    replies: [...comment.replies, newReply],
                  };
                }),
              );

              return;
            }

            const newComment: CampaignComment = {
              id: commentId,
              name,
              message: messageText,
              created_at: createdAt,
              replies: [],
            };

            setComments((previous) => {
              const alreadyExists = previous.some(
                (comment) => comment.id === commentId,
              );

              if (alreadyExists) return previous;

              return [newComment, ...previous];
            });
          }
        } catch (error) {
          console.error(
            "Unable to process crowdfunding WebSocket event:",
            error,
          );
        }
      };

      socket.onclose = () => {
        if (disposed) return;

        reconnectTimer = setTimeout(() => {
          connect();
        }, reconnectDelay);

        reconnectDelay = Math.min(reconnectDelay * 2, 15000);
      };

      socket.onerror = () => {
        socket?.close();
      };
    };

    connect();

    return () => {
      disposed = true;

      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }

      socket?.close();
    };
  }, [slug]);

  // Submit a comment or reply
  const submitComment = async () => {
    const email = commentEmail.trim();
    const message = commentText.trim();

    if (!email || !message || commentSubmitting) return;

    if (!slug) {
      setCommentsError("Unable to identify this campaign.");
      return;
    }

    try {
      setCommentSubmitting(true);
      setCommentsError("");

      const payload: {
        email: string;
        message: string;
        parent?: number;
      } = {
        email,
        message,
      };

      if (replyingTo !== null) {
        payload.parent = replyingTo;
      }

      const res = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/comments/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const data = (await res.json()) as
        | CampaignCommentPostResponse
        | Record<string, unknown>;

      if (!res.ok) {
        throw new Error(getApiErrorMessage(data));
      }

      const responseData = data as CampaignCommentPostResponse;

      if (!responseData.success || !responseData.comment) {
        throw new Error("Unable to post your comment. Please try again.");
      }

      if (replyingTo !== null) {
        const newReply = responseData.comment as CampaignCommentReply;

        setComments((previous) =>
          previous.map((comment) =>
            comment.id === replyingTo
              ? {
                  ...comment,
                  replies: [...(comment.replies || []), newReply],
                }
              : comment,
          ),
        );
      } else {
        const newComment = responseData.comment as CampaignComment;

        setComments((previous) => [
          {
            ...newComment,
            replies: newComment.replies || [],
          },
          ...previous,
        ]);
      }

      setCommentEmail("");
      setCommentText("");
      setReplyingTo(null);
    } catch (err) {
      setCommentsError(
        err instanceof Error
          ? err.message
          : "Unable to post your comment. Please try again.",
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  const cancelReply = () => {
    setReplyingTo(null);
    setCommentEmail("");
    setCommentText("");
    setCommentsError("");
  };

  const totalComments = comments.reduce(
    (total, comment) => total + 1 + (comment.replies?.length || 0),
    0,
  );

  useEffect(() => {
    const open = aboutOpen || docsOpen || contributorsOpen || commentsOpen;

    document.body.style.overflow = open ? "hidden" : "";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAboutOpen(false);
        setDocsOpen(false);
        setContributorsOpen(false);
        setCommentsOpen(false);
      }
    };

    if (open) {
      window.addEventListener("keydown", onKey);
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [aboutOpen, docsOpen, contributorsOpen, commentsOpen]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="w-full max-w-sm rounded-[28px] bg-white p-8 text-center shadow-sm ring-1 ring-purple-100">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-100 border-t-purple-600" />
          <p className="mt-4 text-sm font-semibold text-purple-700">
            Loading live campaign...
          </p>
        </div>
      </div>
    );
  }

  const handleFollowCampaign = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setFollowSubmitting(true);
    setFollowError("");
    setFollowMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/follow/`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: followEmail.trim().toLowerCase(),
          }),
        },
      );

      const data: CampaignActionResponse = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Unable to follow this campaign.",
        );
      }

      setIsFollowing(Boolean(data.is_following));
      setFollowMessage(data.message || "You are now following this campaign.");
    } catch (error) {
      setFollowError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setFollowSubmitting(false);
    }
  };

  const handleReportCampaign = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setReportSubmitting(true);
    setReportError("");
    setReportMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(slug)}/report/`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: reportEmail.trim().toLowerCase(),
            reason: reportReason.trim(),
          }),
        },
      );

      const data: CampaignActionResponse = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Unable to submit your report.",
        );
      }

      setReportMessage(data.message || "Your report has been submitted.");
      setReportReason("");
    } catch (error) {
      setReportError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setReportSubmitting(false);
    }
  };

  if (error || !campaign) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <div className="max-w-md rounded-[28px] bg-white p-8 text-center shadow-sm ring-1 ring-purple-100">
          <h1 className="font-['Bricolage_Grotesque'] text-xl font-bold text-[#190D2E]">
            Campaign unavailable
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            {error || "Campaign not found."}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-purple-700 px-5 py-3 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const current = campaign.campaign;
  const fund = campaign.fundraising;

  if (current.status === "approved") {
    return <CampaignNotActivePage campaign={current} />;
  }

  if (current.status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FC] px-5">
        <p className="text-center text-sm text-gray-600">
          This campaign is currently unavailable.
        </p>
      </div>
    );
  }

  const raised = Number(fund.total_raised);
  const target = Number(fund.target_amount);
  const raw = Number(fund.progress_percentage);
  const progress = Number.isFinite(raw) ? Math.max(0, raw) : 0;
  const barWidth = Math.min(progress, 100);
  const count = fund.contributor_count || 0;
  const gallery = campaign.gallery || [];
  const contributions = campaign.recent_contributions || [];
  const orgName = current.organisation?.name || "Campaign organiser";
  const orgSlug = current.organisation?.slug;

  const orgHref = orgSlug ? `/organisations/${orgSlug}` : null;
  const contributeHref = `/campaign/${slug}/contribute`;
  const remaining = Math.max(target - raised, 0);
  const canContribute = campaign.can_receive_contributions;

  // const unavailableMsg =
  //   campaign.message ||
  //   "Contributions are currently unavailable for this campaign.";

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#F8F7FC] text-[#190D2E]">
      {supportCelebration && (
        <div
          key={supportCelebration.id}
          className="pointer-events-none fixed inset-0 z-80 flex items-center justify-center px-5"
          aria-live="polite"
          role="status"
        >
          <div className="support-celebration relative w-full max-w-105 overflow-hidden rounded-[26px] border border-purple-200/70 bg-white/95 p-5 shadow-[0_30px_100px_-20px_rgba(76,29,149,0.45)] backdrop-blur-2xl sm:p-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-purple-400 via-[#8B5CF6] to-purple-300" />

            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#6D28D9] to-[#A78BFA] text-white shadow-lg shadow-purple-500/25">
                <FiZap size={25} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold tracking-[0.18em] text-purple-600 uppercase">
                  New campaign support
                </p>

                <p className="mt-1 wrap-break-words font-['Bricolage_Grotesque'] text-lg leading-snug font-extrabold text-[#190D2E] sm:text-xl">
                  {supportCelebration.donorName}
                  <span className="font-semibold text-gray-500"> sent </span>
                  <span className="text-purple-700">
                    {supportCelebration.amount}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-purple-100 pt-3">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <p className="text-xs font-semibold text-gray-500">
                Contribution received successfully
              </p>
            </div>
          </div>
        </div>
      )}
      <style>{`
@keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
@keyframes modalIn {
from { opacity: 0; transform: translateY(18px) scale(0.97) }
to { opacity: 1; transform: translateY(0) scale(1) }
}
@keyframes shimmer {
from { transform: translateX(-100%) }
to { transform: translateX(220%) }
}
@keyframes pulseDot {
0%, 100% { transform: scale(1); opacity: 1 }
50% { transform: scale(1.5); opacity: 0.5 }
}
@keyframes breathe {
0%, 100% {
transform: scale(1);
box-shadow: 0 18px 36px -12px rgba(109,40,217,0.65), 0 0 0 0 rgba(109,40,217,0.35);
}
50% {
transform: scale(1.035);
box-shadow: 0 24px 48px -12px rgba(109,40,217,0.8), 0 0 0 10px rgba(109,40,217,0);
}
}
@keyframes breatheRing {
0% { transform: scale(1); opacity: 0.55 }
100% { transform: scale(1.28); opacity: 0 }
}
@keyframes shineSweep {
0% { transform: translateX(-140%) skewX(-18deg) }
55%, 100% { transform: translateX(240%) skewX(-18deg) }
}
@keyframes arrowNudge {
0%, 100% { transform: translateX(0) }
50% { transform: translateX(4px) }
}

@keyframes supportCelebrationIn {
  0% {
    opacity: 0;
    transform: translateY(18px) scale(0.72);
    filter: blur(8px);
  }

  12% {
    opacity: 1;
    transform: translateY(0) scale(1.06);
    filter: blur(0);
  }

  22% {
    transform: translateY(0) scale(1);
  }

  75% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  100% {
    opacity: 0;
    transform: translateY(-18px) scale(0.96);
    filter: blur(3px);
  }
}

.support-celebration {
  animation: supportCelebrationIn 3.2s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .support-celebration {
    animation: none;
  }
}
.modal-backdrop { animation: fadeIn 0.25s ease both }
.modal-panel { animation: modalIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) both }
.progress-shimmer { animation: shimmer 2.2s ease-in-out infinite }
.live-dot { animation: pulseDot 1.6s ease-in-out infinite }
.contribute-breathe { animation: breathe 2.4s ease-in-out infinite }
.contribute-ring { animation: breatheRing 2.4s ease-out infinite }
.contribute-shine { animation: shineSweep 2.8s ease-in-out infinite }
.contribute-arrow { animation: arrowNudge 1.8s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) {
.contribute-breathe, .contribute-ring, .contribute-shine, .contribute-arrow { animation: none }
}
`}</style>

      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-180 -translate-x-1/2 rounded-full bg-purple-200/40 blur-3xl" />

      {/* 1 - STICKY LIVE TOTAL */}
      <div className="sticky top-0 z-50 border-b border-purple-100/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-215 items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-purple-600 uppercase">
              <span className="relative flex h-2 w-2">
                <span className="live-dot absolute h-full w-full rounded-full bg-purple-600" />
                <span className="relative h-2 w-2 rounded-full bg-purple-700" />
              </span>
              Live total raised
            </p>
            <p
              className={`mt-0.5 truncate font-['Bricolage_Grotesque'] text-[30px] leading-none font-extrabold tracking-tight transition-transform duration-300 sm:text-[38px] ${
                bump ? "scale-[1.03]" : "scale-100"
              }`}
            >
              <span className="bg-linear-to-r from-[#6D28D9] to-[#A78BFA] bg-clip-text text-transparent">
                {formatCurrency(animatedRaised, fund.currency)}
              </span>
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1.5 text-xs font-bold text-purple-700">
              <FiZap size={13} />
              LIVE
            </span>
            <span className="hidden text-[11px] font-medium text-gray-400 sm:block">
              {count.toLocaleString("en-NG")} contributors
            </span>
          </div>
        </div>
        {/* ORGANIZER ANNOUNCEMENT - STICKY */}
        {announcement && (
          <div
            aria-live="polite"
            className="border-t border-purple-100 bg-purple-50/90"
          >
            <div className="mx-auto flex max-w-215 items-start gap-2.5 px-5 py-2 sm:px-6">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
                <FiVolume2 size={14} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold tracking-wider text-purple-700 uppercase">
                  Organizer&apos;s announcement
                </p>

                <p className="mt-0.5 text-xs leading-5 whitespace-pre-line text-[#190D2E] sm:text-sm">
                  {announcement.message}
                </p>
              </div>

              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            </div>
          </div>
        )}
      </div>

      <div className="relative mx-auto max-w-215 px-5 pt-3 pb-32 sm:px-6">
        {/* 2 - CURRENT DATE */}
        <div className="flex items-center justify-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-gray-600 shadow-sm ring-1 ring-purple-100">
            <FiCalendar className="text-purple-600" size={15} />
            {formatToday()}
          </span>
        </div>

        {/* 3 - BANNER */}
        <div className="relative mt-5 overflow-hidden rounded-[28px] bg-linear-to-br from-purple-100 via-purple-50 to-[#EDE9FE] shadow-[0_28px_70px_-28px_rgba(109,40,217,0.35)] ring-1 ring-purple-100">
          <div className="relative aspect-video w-full sm:aspect-16/8">
            {current.banner_url ? (
              <Image
                src={current.banner_url}
                alt={current.name}
                fill
                priority
                sizes="(max-width: 860px) 100vw, 860px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-purple-500 shadow-sm">
                  <FiImage size={24} />
                </span>
                <p className="px-6 text-center text-sm font-semibold text-purple-700">
                  {current.name}
                </p>
              </div>
            )}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#190D2E]/45 via-[#6D28D9]/10 to-transparent" />
          <div className="absolute bottom-4 left-4">
            <span className="rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-purple-700 shadow-sm backdrop-blur">
              {current.category || "Campaign"}
            </span>
          </div>
        </div>

        {/* 4 - PROGRESS MARKER */}
        <div className="mt-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-purple-100 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-gray-400 uppercase">
                Progress
              </p>
              <p className="mt-1 flex items-center gap-2 font-['Bricolage_Grotesque'] text-2xl font-extrabold">
                {progress.toFixed(1)}%
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                  <FiTrendingUp size={14} />
                </span>
              </p>
            </div>
            <p className="text-right text-sm text-gray-500">
              <span className="font-bold text-[#190D2E]">
                {formatCurrency(remaining, fund.currency)}
              </span>{" "}
              remaining of{" "}
              <span className="font-bold text-[#190D2E]">
                {formatCurrency(target, fund.currency)}
              </span>
            </p>
          </div>
          <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-purple-100">
            <div
              className="relative h-full rounded-full bg-linear-to-r from-purple-600 to-purple-400 transition-all duration-700"
              style={{ width: `${barWidth}%` }}
            >
              <span className="progress-shimmer absolute inset-y-0 w-1/2 bg-white/40 blur-sm" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400">
            <span> Contributors : {count.toLocaleString("en-NG")} </span>

            <span className="inline-flex items-center gap-1.5 font-semibold text-purple-600">
              <FiEye size={15} />
              {current.view_count.toLocaleString("en-NG")}{" "}
              {current.view_count === 1 ? "view" : "views"}
            </span>

            <span>Goal {formatCurrency(target, fund.currency)}</span>
          </div>
        </div>

        {/* 5 - TITLE + ABOUT + ORGANIZER */}
        <div className="mt-7">
          <h1 className="font-['Bricolage_Grotesque'] text-[30px] leading-[1.12] font-extrabold tracking-tight sm:text-[38px]">
            {current.name}
          </h1>

          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-purple-100 bg-purple-50 px-3 py-1.5">
            <FiCalendar size={14} className="text-purple-600" />
            <span className="text-xs font-semibold text-purple-700">
              {getCampaignCountdown(current.end_date, current.is_expired)}
            </span>
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <button
              type="button"
              onClick={() => {
                setAboutCollapsed(false);
                setAboutOpen(true);
              }}
              className="flex flex-1 items-center justify-center gap-2.5 rounded-2xl bg-white px-5 py-4 text-sm font-bold text-purple-700 shadow-sm ring-1 ring-purple-200 transition hover:bg-purple-50 active:scale-[0.99]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100">
                <FiBookOpen size={17} />
              </span>
              About Campaign
              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px]">
                View story
              </span>
            </button>
            {orgHref ? (
              <Link
                href={orgHref}
                className="group flex flex-1 items-center gap-3 rounded-2xl bg-linear-to-br from-[#6D28D9] to-[#A78BFA] p-4 text-white shadow-[0_18px_36px_-16px_rgba(109,40,217,0.7)] transition hover:brightness-105 active:scale-[0.99]"
              >
                <span className="relative flex h-11 w-11 shrink-0 items-center overflow-hidden justify-center rounded-full bg-purple-50">
                  {campaign.campaign.organisation.logo_url ? (
                    <Image
                      src={campaign.campaign.organisation.logo_url}
                      alt={`${orgName} logo`}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  ) : (
                    <FiBriefcase className="h-5 w-5 text-[#5426a8]" />
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold tracking-[0.12em] text-white/75 uppercase">
                    Campaign Organizer
                  </span>
                  <span className="mt-0.5 block truncate text-[15px] font-bold">
                    {orgName}
                  </span>
                </span>

                <FiExternalLink
                  size={17}
                  className="shrink-0 text-white/80 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
            ) : (
              <div className="flex flex-1 items-center gap-3 rounded-2xl bg-purple-100 p-4 text-[#190D2E]">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-purple-200 text-lg font-extrabold">
                  {orgName.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-purple-600">
                    Campaign Organizer
                  </span>
                  <span className="mt-0.5 block truncate text-[15px] font-bold">
                    {orgName}
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 6 - VIEW DOCUMENT */}
        <button
          type="button"
          onClick={() => {
            setSelectedDoc(0);
            setDocsOpen(true);
          }}
          className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-5 py-4 text-sm font-bold text-[#190D2E] shadow-sm ring-1 ring-purple-100 transition hover:bg-purple-50/70 active:scale-[0.99]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
            <FiFileText size={17} />
          </span>
          View Document
          <span className="rounded-full bg-[#190D2E] px-2.5 py-1 text-[11px] font-bold text-white">
            {gallery.length}
          </span>
          <span className="text-xs font-medium text-gray-400">
            {gallery.length === 1 ? "file" : "files"}
          </span>
        </button>

        {/* FOLLOW + REPORT */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setFollowError("");
              setFollowMessage("");
              setFollowModalOpen(true);
            }}
            className={`flex min-h-14 items-center justify-center gap-2 rounded-2xl px-4 py-4 font-bold transition active:scale-[0.98] ${
              isFollowing
                ? "bg-purple-100 text-purple-800 ring-1 ring-purple-200"
                : "bg-white text-purple-700 shadow-sm ring-1 ring-purple-200 hover:bg-purple-50"
            }`}
          >
            <FiUsers size={19} />
            <span>{isFollowing ? "Following" : "Follow"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setReportError("");
              setReportMessage("");
              setReportModalOpen(true);
            }}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-4 font-bold text-gray-600 shadow-sm ring-1 ring-gray-200 transition hover:bg-gray-50 active:scale-[0.98]"
          >
            <FiFlag size={18} />
            <span>Report</span>
          </button>
        </div>

        {/* 7 - CONTRIBUTORS */}
        <section className="mt-8 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-purple-100 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                <FiUsers size={17} />
              </span>

              <div>
                <h2 className="font-['Bricolage_Grotesque'] text-lg font-bold">
                  Contributors
                </h2>

                <p className="text-xs text-gray-400">
                  {count.toLocaleString("en-NG")} supporters
                </p>
              </div>
            </div>

            {contributions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setContributorsCollapsed(false);
                  setContributorsOpen(true);
                }}
                aria-label="View all contributors"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700 ring-1 ring-purple-100 transition hover:bg-purple-100 active:scale-95"
              >
                <FiArrowRight size={18} />
              </button>
            )}
          </div>

          <p className="mt-2 text-sm text-gray-500">
            Live support from people backing this campaign.
          </p>

          {contributions.length > 0 ? (
            <div className="mt-4 divide-y divide-purple-50">
              {contributions.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-purple-600 to-purple-400 text-sm font-bold text-white">
                      {c.donor_name.charAt(0).toUpperCase()}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#190D2E]">
                        {c.donor_name}
                      </p>

                      <p className="mt-0.5 text-xs text-gray-400">
                        {formatDate(c.contributed_at)}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-full bg-purple-50 px-3 py-2 text-xs font-extrabold text-purple-700 sm:text-sm">
                    {formatCurrency(c.amount, c.currency)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-purple-200 bg-purple-50/40 px-5 py-8 text-center">
              <p className="font-semibold text-gray-600">
                No contributions yet
              </p>

              <p className="mt-1 text-sm text-gray-400">
                Be the first to appear on this live wall.
              </p>
            </div>
          )}

          {contributions.length > 4 && (
            <button
              type="button"
              onClick={() => {
                setContributorsCollapsed(false);
                setContributorsOpen(true);
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-50 py-3 text-sm font-bold text-purple-700 transition hover:bg-purple-100"
            >
              View all contributors
              <FiArrowRight size={15} />
            </button>
          )}
        </section>

        {/* 8 - COMMENTS AND REPLIES */}
        <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-purple-100 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                <FiMessageCircle size={17} />
              </span>
              <h2 className="font-['Bricolage_Grotesque'] text-lg font-bold">
                Comments
              </h2>
            </div>

            <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-700">
              {totalComments}
            </span>
          </div>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Share encouragement and connect with other people supporting this
            campaign.
          </p>

          {/* Comments loading */}
          {commentsLoading && (
            <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-purple-50/60 px-4 py-6 text-sm text-purple-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-purple-200 border-t-purple-600" />
              Loading comments...
            </div>
          )}

          {/* Comments error */}
          {!commentsLoading && commentsError && comments.length === 0 && (
            <div className="mt-5 rounded-2xl bg-red-50 px-4 py-4 text-sm leading-6 text-red-600">
              {commentsError}
            </div>
          )}

          {/* Empty comments */}
          {!commentsLoading && comments.length === 0 && !commentsError && (
            <p className="mt-5 rounded-2xl bg-purple-50/60 px-4 py-4 text-center text-sm text-gray-500">
              No comments yet. Share some encouragement for this campaign.
            </p>
          )}

          {/* Comments list */}
          <div className="mt-5 space-y-5">
            {comments.slice(0, 5).map((cm) => (
              <div key={cm.id} className="space-y-3">
                {/* Original comment */}
                <div className="flex gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                    {(cm.name || "S").charAt(0).toUpperCase()}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="rounded-2xl rounded-tl-md bg-[#F8F7FC] px-4 py-3 ring-1 ring-purple-100/70">
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-bold text-[#190D2E]">
                          {cm.name}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatCommentDate(cm.created_at)}
                        </span>
                      </p>

                      <p className="mt-1 text-sm leading-6 whitespace-pre-line text-gray-600">
                        {cm.message}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setReplyingTo(replyingTo === cm.id ? null : cm.id);
                        setCommentEmail("");
                        setCommentText("");
                        setCommentsError("");
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 px-2 text-xs font-bold text-purple-700 transition hover:text-purple-900"
                    >
                      <FiMessageCircle size={13} />
                      {replyingTo === cm.id ? "Cancel reply" : "Reply"}
                    </button>
                  </div>
                </div>

                {/* Replies */}
                {cm.replies && cm.replies.length > 0 && (
                  <div className="ml-9 space-y-3 border-l-2 border-purple-100 pl-4 sm:ml-12">
                    {cm.replies.map((reply) => (
                      <div key={reply.id} className="flex gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-50 text-xs font-bold text-purple-700 ring-1 ring-purple-100">
                          {(reply.name || "S").charAt(0).toUpperCase()}
                        </span>

                        <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-purple-50/60 px-3.5 py-3 ring-1 ring-purple-100/70">
                          <p className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-bold text-[#190D2E]">
                              {reply.name}
                            </span>
                            <span className="text-xs text-gray-400">
                              {formatCommentDate(reply.created_at)}
                            </span>
                          </p>

                          <p className="mt-1 text-sm leading-6 whitespace-pre-line text-gray-600">
                            {reply.message}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline reply form */}
                {replyingTo === cm.id && (
                  <form
                    className="ml-9 rounded-2xl border border-purple-100 bg-purple-50/50 p-4 sm:ml-12"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitComment();
                    }}
                  >
                    <p className="text-xs font-bold tracking-wide text-purple-700 uppercase">
                      Reply to {cm.name}
                    </p>

                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={commentEmail}
                      onChange={(e) => setCommentEmail(e.target.value)}
                      placeholder="Your supporter email"
                      className="mt-3 w-full rounded-xl border border-purple-100 bg-white px-4 py-3 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-400"
                    />

                    <textarea
                      required
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write your reply..."
                      rows={3}
                      maxLength={2000}
                      className="mt-3 w-full resize-none rounded-xl border border-purple-100 bg-white px-4 py-3 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-400"
                    />

                    {commentsError && (
                      <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs leading-5 text-red-600">
                        {commentsError}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={
                          !commentEmail.trim() ||
                          !commentText.trim() ||
                          commentSubmitting
                        }
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#6D28D9] to-purple-500 px-4 py-3 text-sm font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FiSend size={14} />
                        {commentSubmitting ? "Posting..." : "Post reply"}
                      </button>

                      <button
                        type="button"
                        onClick={cancelReply}
                        disabled={commentSubmitting}
                        className="rounded-xl border border-purple-200 bg-white px-4 py-3 text-sm font-semibold text-purple-700 transition hover:bg-purple-50 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
          {comments.length > 5 && (
            <button
              type="button"
              onClick={() => {
                setCommentsCollapsed(false);
                setCommentsOpen(true);
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-50 py-3.5 text-sm font-bold text-purple-700 transition hover:bg-purple-100"
            >
              View all {comments.length} comments
              <FiArrowRight size={15} />
            </button>
          )}

          {/* New comment form */}
          {replyingTo === null && (
            <form
              className="mt-6 border-t border-purple-100 pt-5"
              onSubmit={(e) => {
                e.preventDefault();
                void submitComment();
              }}
            >
              <label className="text-xs font-bold tracking-wide text-gray-500 uppercase">
                Add a comment
              </label>

              <p className="mt-1 text-xs leading-5 text-gray-400">
                Only people who have successfully supported this campaign can
                post comments.
              </p>

              <input
                type="email"
                required
                autoComplete="email"
                value={commentEmail}
                onChange={(e) => setCommentEmail(e.target.value)}
                placeholder="Your supporter email"
                className="mt-3 w-full rounded-xl border border-purple-100 bg-[#F8F7FC] px-4 py-3 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-400 focus:bg-white"
              />

              <textarea
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write something supportive..."
                rows={3}
                maxLength={2000}
                className="mt-3 w-full resize-none rounded-xl border border-purple-100 bg-[#F8F7FC] px-4 py-3 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-400 focus:bg-white"
              />

              {commentsError && (
                <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm leading-6 text-red-600">
                  {commentsError}
                </p>
              )}

              <button
                type="submit"
                disabled={
                  !commentEmail.trim() ||
                  !commentText.trim() ||
                  commentSubmitting
                }
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#6D28D9] to-purple-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-600/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiSend size={15} />
                {commentSubmitting ? "Posting..." : "Post comment"}
              </button>
            </form>
          )}
        </section>

        <div className="mt-6 flex items-start gap-3 rounded-[20px] bg-purple-50/70 p-4 ring-1 ring-purple-100">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600 shadow-sm">
            <FiShield size={17} />
          </span>
          <p className="text-xs leading-5 text-gray-500">
            <span className="font-bold text-[#190D2E]">
              Support with confidence.
            </span>{" "}
            This is a live campaign page. Totals update automatically as new
            contributions come in.
          </p>
        </div>
      </div>

      {/* STICKY BOTTOM CONTRIBUTE - always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-purple-100 bg-white/88 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-215 items-center justify-between gap-3 px-5 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-[#190D2E]">
              Support this campaign
            </p>
            <p className="truncate text-xs text-gray-500">
              {formatCurrency(remaining, fund.currency)} to go
            </p>
          </div>

          {current.is_expired ? (
            <span className="shrink-0 rounded-full bg-gray-100 px-4 py-2.5 text-xs font-bold text-gray-500">
              Expired
            </span>
          ) : canContribute ? (
            <Link
              href={contributeHref}
              className="contribute-breathe relative flex shrink-0 items-center gap-2 overflow-hidden rounded-full bg-linear-to-r from-[#6D28D9] to-[#A78BFA] px-5 py-3 text-sm font-bold text-white"
            >
              <span className="contribute-shine pointer-events-none absolute inset-y-0 w-1/3 bg-linear-to-r from-transparent via-white/30 to-transparent" />
              <FiZap size={15} />
              Contribute
              <FiArrowRight size={15} className="contribute-arrow" />
            </Link>
          ) : (
            <span className="shrink-0 rounded-full bg-purple-100 px-4 py-2.5 text-xs font-bold text-purple-700">
              Paused
            </span>
          )}
        </div>
      </div>

      {/* ALL CONTRIBUTORS MODAL */}
      {contributorsOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-100 flex items-end justify-center bg-[#190D2E]/45 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => setContributorsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contributors-modal-title"
            className="modal-panel flex max-h-[88vh] w-full max-w-155 flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-purple-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-purple-600 uppercase">
                  Campaign supporters
                </p>

                <h3
                  id="contributors-modal-title"
                  className="mt-1 font-['Bricolage_Grotesque'] text-lg font-bold"
                >
                  All Contributors
                </h3>

                <p className="mt-0.5 text-xs text-gray-400">
                  {contributions.length} recent contributions
                </p>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => setContributorsCollapsed((v) => !v)}
                  aria-label="Collapse contributors"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
                >
                  <FiChevronDown
                    size={18}
                    className={`transition-transform duration-300 ${
                      contributorsCollapsed ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setContributorsOpen(false)}
                  aria-label="Close contributors"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            <div
              className="overflow-hidden transition-all duration-300 ease-in-out"
              style={{
                maxHeight: contributorsCollapsed ? 0 : "65vh",
                opacity: contributorsCollapsed ? 0 : 1,
              }}
            >
              <div className="max-h-[65vh] overflow-y-auto px-5 py-4 sm:px-6">
                {contributions.length > 0 ? (
                  <div className="divide-y divide-purple-50">
                    {contributions.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-purple-600 to-purple-400 text-sm font-bold text-white">
                            {c.donor_name.charAt(0).toUpperCase()}
                          </span>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#190D2E]">
                              {c.donor_name}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {formatDate(c.contributed_at)}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-full bg-purple-50 px-3 py-2 text-xs font-extrabold text-purple-700 sm:text-sm">
                          {formatCurrency(c.amount, c.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-8 text-center text-sm text-gray-400">
                    No contributors yet.
                  </p>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-purple-100 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setContributorsOpen(false)}
                className="w-full rounded-xl bg-[#6D28D9] py-3.5 text-sm font-bold text-white transition hover:brightness-110"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ALL COMMENTS MODAL */}
      {commentsOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-100 flex items-end justify-center bg-[#190D2E]/45 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => setCommentsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="comments-modal-title"
            className="modal-panel flex max-h-[90vh] w-full max-w-155 flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-purple-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-purple-600 uppercase">
                  Community conversation
                </p>

                <h3
                  id="comments-modal-title"
                  className="mt-1 font-['Bricolage_Grotesque'] text-lg font-bold"
                >
                  All Comments
                </h3>

                <p className="mt-0.5 text-xs text-gray-400">
                  {totalComments} comments and replies
                </p>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => setCommentsCollapsed((v) => !v)}
                  aria-label="Collapse comments"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
                >
                  <FiChevronDown
                    size={18}
                    className={`transition-transform duration-300 ${
                      commentsCollapsed ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setCommentsOpen(false)}
                  aria-label="Close comments"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            <div
              className="overflow-hidden transition-all duration-300 ease-in-out"
              style={{
                maxHeight: commentsCollapsed ? 0 : "70vh",
                opacity: commentsCollapsed ? 0 : 1,
              }}
            >
              <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                {commentsLoading ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-sm text-purple-600">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-purple-200 border-t-purple-600" />
                    Loading comments...
                  </div>
                ) : comments.length > 0 ? (
                  comments.map((cm) => (
                    <div key={cm.id} className="space-y-3">
                      <div className="flex gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                          {(cm.name || "S").charAt(0).toUpperCase()}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="rounded-2xl rounded-tl-md bg-[#F8F7FC] px-4 py-3 ring-1 ring-purple-100/70">
                            <p className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-bold text-[#190D2E]">
                                {cm.name}
                              </span>

                              <span className="text-xs text-gray-400">
                                {formatCommentDate(cm.created_at)}
                              </span>
                            </p>

                            <p className="mt-1 text-sm leading-6 whitespace-pre-line text-gray-600">
                              {cm.message}
                            </p>
                          </div>
                        </div>
                      </div>

                      {cm.replies && cm.replies.length > 0 && (
                        <div className="ml-9 space-y-3 border-l-2 border-purple-100 pl-4 sm:ml-12">
                          {cm.replies.map((reply) => (
                            <div key={reply.id} className="flex gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-50 text-xs font-bold text-purple-700 ring-1 ring-purple-100">
                                {(reply.name || "S").charAt(0).toUpperCase()}
                              </span>

                              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-purple-50/60 px-3.5 py-3 ring-1 ring-purple-100/70">
                                <p className="flex flex-wrap items-center gap-2 text-sm">
                                  <span className="font-bold text-[#190D2E]">
                                    {reply.name}
                                  </span>

                                  <span className="text-xs text-gray-400">
                                    {formatCommentDate(reply.created_at)}
                                  </span>
                                </p>

                                <p className="mt-1 text-sm leading-6 whitespace-pre-line text-gray-600">
                                  {reply.message}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-gray-400">
                    No comments yet.
                  </p>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-purple-100 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setCommentsOpen(false)}
                className="w-full rounded-xl bg-[#6D28D9] py-3.5 text-sm font-bold text-white transition hover:brightness-110"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABOUT MODAL */}
      {aboutOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-100 flex items-end justify-center bg-[#190D2E]/45 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => setAboutOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="modal-panel max-h-[88vh] w-full max-w-155 overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-purple-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-purple-600 uppercase">
                  About Campaign
                </p>
                <h3 className="mt-1 font-['Bricolage_Grotesque'] text-lg leading-tight font-bold">
                  {current.name}
                </h3>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => setAboutCollapsed((v) => !v)}
                  aria-label="Collapse about"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
                >
                  <FiChevronDown
                    size={18}
                    className={`transition-transform duration-500 ${
                      aboutCollapsed ? "rotate-180" : "rotate-0"
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setAboutOpen(false)}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            <div
              className="overflow-hidden transition-all duration-500 ease-in-out"
              style={{ maxHeight: aboutCollapsed ? 0 : 520 }}
            >
              <div className="max-h-130 overflow-y-auto px-5 py-5 sm:px-6">
                <p className="text-[15px] leading-8 whitespace-pre-line text-gray-600">
                  {current.about}
                </p>

                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-purple-50 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-purple-600 to-purple-400 font-bold text-white">
                    {orgName.charAt(0).toUpperCase()}
                  </span>

                  <div>
                    <p className="text-[11px] font-bold tracking-wide text-purple-600 uppercase">
                      Campaign Organizers
                    </p>
                    {orgHref ? (
                      <Link
                        href={orgHref}
                        className="font-bold text-[#190D2E] underline decoration-purple-300 underline-offset-4"
                      >
                        {orgName}
                      </Link>
                    ) : (
                      <span className="font-bold text-[#190D2E]">
                        {orgName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-purple-100 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                className="w-full rounded-xl bg-[#6D28D9] py-3.5 text-sm font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOLLOW CAMPAIGN MODAL */}
      {followModalOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-100 flex items-end justify-center bg-[#190D2E]/50 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => setFollowModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="follow-modal-title"
            className="modal-panel w-full max-w-115 overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-purple-100 px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
                  <FiUsers size={22} />
                </span>

                <div>
                  <h3
                    id="follow-modal-title"
                    className="font-['Bricolage_Grotesque'] text-xl font-bold"
                  >
                    Follow campaign
                  </h3>
                  <p className="mt-1 text-base text-gray-500">
                    Stay connected with this campaign.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFollowModalOpen(false)}
                aria-label="Close follow modal"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
              >
                <FiX size={19} />
              </button>
            </div>

            <form onSubmit={handleFollowCampaign} className="px-5 py-6 sm:px-6">
              <p className="text-base leading-7 text-gray-600">
                Enter the email address you used when contributing to this
                campaign. Following lets you stay connected with its progress.
              </p>

              <label
                htmlFor="follow-email"
                className="mt-5 block font-bold text-[#190D2E]"
              >
                Supporter email
              </label>

              <input
                id="follow-email"
                type="email"
                required
                autoComplete="email"
                value={followEmail}
                onChange={(event) => setFollowEmail(event.target.value)}
                placeholder="Enter your contribution email"
                className="mt-2 w-full rounded-xl border border-purple-100 bg-[#F8F7FC] px-4 py-4 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-400 focus:bg-white"
              />

              {followError && (
                <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-base leading-6 text-red-600">
                  {followError}
                </p>
              )}

              {followMessage && (
                <div className="mt-4 flex items-start gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-base leading-6 text-emerald-700">
                  <FiCheckCircle className="mt-1 shrink-0" size={19} />
                  <p>{followMessage}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  followSubmitting || !followEmail.trim() || isFollowing
                }
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#6D28D9] to-purple-500 px-5 py-4 font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiUsers size={18} />
                {followSubmitting
                  ? "Processing..."
                  : isFollowing
                    ? "Already following"
                    : "Follow campaign"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REPORT CAMPAIGN MODAL */}
      {reportModalOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-100 flex items-end justify-center bg-[#190D2E]/50 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => setReportModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
            className="modal-panel w-full max-w-115 overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-purple-100 px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                  <FiFlag size={21} />
                </span>

                <div>
                  <h3
                    id="report-modal-title"
                    className="font-['Bricolage_Grotesque'] text-xl font-bold"
                  >
                    Report campaign
                  </h3>
                  <p className="mt-1 text-base text-gray-500">
                    Help us keep the community safe.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                aria-label="Close report modal"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100"
              >
                <FiX size={19} />
              </button>
            </div>

            <form onSubmit={handleReportCampaign} className="px-5 py-6 sm:px-6">
              <p className="text-base leading-7 text-gray-600">
                If something about this campaign concerns you, tell us what
                happened. Our team will review your report.
              </p>

              <label
                htmlFor="report-email"
                className="mt-5 block font-bold text-[#190D2E]"
              >
                Supporter email
              </label>

              <input
                id="report-email"
                type="email"
                required
                autoComplete="email"
                value={reportEmail}
                onChange={(event) => setReportEmail(event.target.value)}
                placeholder="Enter your contribution email"
                className="mt-2 w-full rounded-xl border border-purple-100 bg-[#F8F7FC] px-4 py-4 text-base text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-400 focus:bg-white"
              />

              <label
                htmlFor="report-reason"
                className="mt-5 block font-bold text-[#190D2E]"
              >
                Why are you reporting this campaign?
              </label>

              <textarea
                id="report-reason"
                required
                rows={5}
                minLength={10}
                maxLength={5000}
                value={reportReason}
                onChange={(event) => setReportReason(event.target.value)}
                placeholder="Explain your concern in detail..."
                className="mt-2 w-full resize-none rounded-xl border border-purple-100 bg-[#F8F7FC] px-4 py-4 text-base leading-7 text-[#190D2E] outline-none placeholder:text-gray-400 focus:border-purple-400 focus:bg-white"
              />

              <p className="mt-2 text-right text-base text-gray-400">
                {reportReason.length.toLocaleString("en-NG")} / 5,000
              </p>

              {reportError && (
                <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-base leading-6 text-red-600">
                  {reportError}
                </p>
              )}

              {reportMessage && (
                <div className="mt-3 flex items-start gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-base leading-6 text-emerald-700">
                  <FiCheckCircle className="mt-1 shrink-0" size={19} />
                  <p>{reportMessage}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  reportSubmitting ||
                  !reportEmail.trim() ||
                  reportReason.trim().length < 10
                }
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#190D2E] px-5 py-4 font-bold text-white transition hover:bg-[#2D1850] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiFlag size={18} />
                {reportSubmitting ? "Submitting report..." : "Submit report"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DOCUMENTS MODAL */}
      {docsOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-100 flex items-end justify-center bg-[#190D2E]/45 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => {
            setDocsOpen(false);
            setDocumentExpanded(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Campaign documents"
            className="modal-panel relative max-h-[90dvh] w-full max-w-180 overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between gap-3 border-b border-purple-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-purple-600 uppercase">
                  Campaign Documents
                </p>

                <h3 className="mt-1 font-['Bricolage_Grotesque'] text-lg font-bold">
                  {gallery.length} {gallery.length === 1 ? "file" : "files"}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDocsOpen(false);
                  setDocumentExpanded(false);
                }}
                aria-label="Close documents"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition hover:bg-purple-100 active:scale-95"
              >
                <FiX size={18} />
              </button>
            </div>

            {/* DOCUMENT CONTENT */}
            {gallery.length > 0 ? (
              <div className="max-h-[calc(90dvh-76px)] overflow-y-auto px-5 py-5 sm:px-6">
                {/* MAIN DOCUMENT */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Enlarge selected document"
                  onClick={() => setDocumentExpanded(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setDocumentExpanded(true);
                    }
                  }}
                  className="group relative aspect-16/10 w-full cursor-zoom-in overflow-hidden rounded-[20px] bg-purple-50 ring-1 ring-purple-100"
                >
                  <Image
                    src={gallery[selectedDoc].image_url}
                    alt={gallery[selectedDoc].caption || current.name}
                    fill
                    sizes="(max-width: 720px) 100vw, 720px"
                    className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                  />

                  <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-full bg-[#211139]/75 px-3 py-2 text-[11px] font-semibold text-white shadow-lg backdrop-blur-md">
                    <FiMaximize2 size={13} />
                    Tap to enlarge
                  </div>
                </div>

                {/* DOCUMENT CAPTION */}
                {gallery[selectedDoc].caption && (
                  <p className="mt-3 rounded-2xl bg-purple-50 px-4 py-3 text-sm leading-6 text-gray-600">
                    {gallery[selectedDoc].caption}
                  </p>
                )}

                {/* DOCUMENT COUNTER */}
                <div className="mt-5 flex items-center justify-between">
                  <p className="text-xs font-bold tracking-wide text-gray-500">
                    SELECT DOCUMENT
                  </p>

                  <p className="text-xs font-semibold tabular-nums text-purple-600">
                    {selectedDoc + 1} / {gallery.length}
                  </p>
                </div>

                {/* DOCUMENT THUMBNAILS */}
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {gallery.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedDoc(idx);
                        setDocumentExpanded(false);
                      }}
                      aria-label={`View document ${idx + 1}`}
                      aria-pressed={idx === selectedDoc}
                      className={`relative aspect-4/3 overflow-hidden rounded-xl ring-2 transition-all ${
                        idx === selectedDoc
                          ? "scale-[0.98] ring-purple-600"
                          : "ring-purple-100 opacity-80 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={item.image_url}
                        alt={item.caption || current.name}
                        fill
                        sizes="25vw"
                        className="object-cover"
                      />

                      {idx === selectedDoc && (
                        <div className="absolute inset-0 flex items-center justify-center bg-purple-900/15">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-purple-700 shadow">
                            <FiCheck size={14} />
                          </span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* EMPTY STATE */
              <div className="px-5 py-10 text-center sm:px-6">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-400">
                  <FiImage size={22} />
                </span>

                <p className="mt-3 font-bold text-gray-600">No documents yet</p>

                <p className="mt-1 text-sm text-gray-400">
                  Files shared by the organizer will appear here.
                </p>
              </div>
            )}
          </div>

          {/* FULL-SCREEN DOCUMENT VIEWER */}
          {documentExpanded && gallery[selectedDoc] && (
            <div
              className="fixed inset-0 z-200 flex items-center justify-center bg-[#10091B]/97 p-3 sm:p-6"
              onClick={() => setDocumentExpanded(false)}
            >
              {/* TOP CONTROLS */}
              <div className="absolute left-4 right-4 top-4 z-20 flex items-center justify-between sm:left-6 sm:right-6">
                <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xl">
                  Document {selectedDoc + 1} of {gallery.length}
                </div>

                <button
                  type="button"
                  onClick={() => setDocumentExpanded(false)}
                  aria-label="Close enlarged document"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white shadow-lg backdrop-blur-xl transition hover:bg-white/20 active:scale-95"
                >
                  <FiX size={22} />
                </button>
              </div>

              {/* ENLARGED IMAGE */}
              <div
                className="relative h-full w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <Image
                  src={gallery[selectedDoc].image_url}
                  alt={gallery[selectedDoc].caption || current.name}
                  fill
                  sizes="100vw"
                  className="object-contain"
                  priority
                />
              </div>

              {/* BOTTOM CAPTION */}
              {gallery[selectedDoc].caption && (
                <div className="absolute bottom-5 left-4 right-4 z-20 mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center text-sm leading-6 text-white backdrop-blur-xl sm:bottom-7">
                  {gallery[selectedDoc].caption}
                </div>
              )}

              {!gallery[selectedDoc].caption && (
                <div className="absolute bottom-6 left-0 right-0 z-20 text-center">
                  <span className="rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white/75 backdrop-blur-xl">
                    Tap outside the document to return
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
