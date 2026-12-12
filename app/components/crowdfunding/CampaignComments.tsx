"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiChevronDown,
  FiChevronUp,
  FiMessageCircle,
  FiRefreshCw,
  FiX,
} from "react-icons/fi";
import { bricolage, fredoka } from "../../font";

interface CampaignCommentItem {
  id: number;
  parent_id: number | null;
  message: string;
  created_at: string;
  updated_at: string;
  contributor: {
    name: string;
    is_anonymous: boolean;
    contribution_reference: string;
  };
}

interface CommentsResponse {
  success: boolean;
  campaign: { id: number; name: string; slug: string };
  summary: { total_comments: number };
  comments: CampaignCommentItem[];
  pagination: {
    current_page: number;
    page_size: number;
    total_pages: number;
    total_items: number;
    has_next: boolean;
    has_previous: boolean;
  };
}

interface CampaignCommentsProps {
  campaignId: number;
  campaignSlug: string;
}

const API_BASE_URL = "https://api.tippified.com";

function formatCommentDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name: string) {
  const cleaned = name.trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function CommentCard({ comment }: { comment: CampaignCommentItem }) {
  const isReply = comment.parent_id !== null;
  return (
    <article
      className={`flex gap-3 p-5 sm:p-6 ${
        isReply ? "ml-4 border-l-2 border-purple-200 pl-4 sm:ml-10 sm:pl-5" : ""
      }`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-50 text-[13px] font-bold text-purple-700 ring-1 ring-purple-100">
        {getInitials(comment.contributor.name)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3
            className={`${fredoka.className} text-[15px] font-bold leading-5 text-zinc-900`}
          >
            {comment.contributor.name}
          </h3>
          {comment.contributor.is_anonymous && (
            <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-bold text-purple-700">
              Anonymous
            </span>
          )}
          {isReply && (
            <span className="rounded-full border border-purple-100 px-2 py-0.5 text-[11px] font-bold text-purple-700">
              Reply
            </span>
          )}
          <span className="text-[12px] text-zinc-400">
            • {formatCommentDate(comment.created_at)}
          </span>
        </div>
        <p className="mt-2 whitespace-pre-wrap wrap-break-words text-[14px] leading-6 text-zinc-600">
          {comment.message}
        </p>
        <p className="mt-2 text-[12px] text-zinc-400">
          {isReply ? `Reply to comment #${comment.parent_id} • ` : ""}Comment #
          {comment.id}
        </p>
      </div>
    </article>
  );
}

function Skeleton() {
  return (
    <div className="space-y-0">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex gap-3 p-5">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-purple-100" />
          <div className="flex-1">
            <div className="h-3.5 w-32 animate-pulse rounded-full bg-purple-100" />
            <div className="mt-3 h-3.5 w-full animate-pulse rounded-full bg-purple-50" />
            <div className="mt-2 h-3.5 w-3/4 animate-pulse rounded-full bg-purple-50" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function CampaignComments({
  campaignId,
  campaignSlug,
}: CampaignCommentsProps) {
  const [data, setData] = useState<CommentsResponse | null>(null);
  const [previewComments, setPreviewComments] = useState<CampaignCommentItem[]>(
    [],
  );
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const fetchComments = useCallback(
    async (requestedPage: number, background = false) => {
      if (background) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/comments/?page=${requestedPage}&page_size=5`,
          { method: "GET", credentials: "include", cache: "no-store" },
        );
        const result = (await response.json()) as
          | CommentsResponse
          | { success: false; message?: string };
        if (!response.ok) {
          throw new Error(
            "message" in result && result.message
              ? result.message
              : "Unable to load campaign comments.",
          );
        }
        const commentsData = result as CommentsResponse;
        setData(commentsData);
        setPage(commentsData.pagination.current_page);
        if (requestedPage === 1) setPreviewComments(commentsData.comments);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading comments.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [campaignId],
  );

  useEffect(() => {
    void fetchComments(1);
  }, [fetchComments]);

  // Live comment updates.
  useEffect(() => {
    if (!campaignSlug) return;
    const socket = new WebSocket(
      `wss://api.tippified.com/ws/crowdfunding/${encodeURIComponent(campaignSlug)}/`,
    );
    socket.onmessage = (message) => {
      try {
        const payload: unknown = JSON.parse(message.data);
        if (
          typeof payload === "object" &&
          payload !== null &&
          "event" in payload &&
          payload.event === "comment.created"
        ) {
          void fetchComments(1, true);
        }
      } catch (err: unknown) {
        console.error("Failed to process campaign comment event:", err);
      }
    };
    socket.onerror = (err) => {
      console.error("Campaign comments WebSocket error:", err);
    };
    return () => {
      socket.close();
    };
  }, [campaignSlug, fetchComments]);

  // Close the modal with Escape and prevent background scrolling.
  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModalOpen(false);
        setIsCollapsed(false);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen]);

  const openModal = () => {
    setIsCollapsed(false);
    setIsModalOpen(true);
    if (page !== 1) void fetchComments(1);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setIsCollapsed(false);
  };

  const pagination = data?.pagination;

  return (
    <>
      <section
        className={`${bricolage.className} overflow-hidden rounded-[20px] border border-purple-100 bg-white shadow-[0_8px_30px_rgba(109,40,217,0.06)]`}
      >
        {/* Heading */}
        <div className="flex flex-wrap items-start justify-between gap-3 p-5 sm:p-6 sm:pb-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
              <FiMessageCircle size={18} />
            </div>
            <div>
              <h2
                className={`${fredoka.className} text-[17px] font-bold leading-6 text-zinc-900`}
              >
                Campaign comments
              </h2>
              <p className="mt-0.5 text-[13px] leading-5 text-zinc-500">
                Messages and replies from your supporters.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {data && (
              <span className="rounded-full bg-purple-50 px-3 py-1.5 text-[12px] font-bold text-purple-800">
                {data.summary.total_comments}{" "}
                {data.summary.total_comments === 1 ? "comment" : "comments"}
              </span>
            )}
            <button
              type="button"
              onClick={() => void fetchComments(1, true)}
              disabled={refreshing}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-purple-100 px-3.5 text-[13px] font-bold text-purple-700 disabled:opacity-50"
            >
              <FiRefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing" : "Refresh"}
            </button>
          </div>
        </div>

        {loading && !data && <Skeleton />}

        {error && !data && (
          <div className="p-5 pt-0 sm:p-6 sm:pt-0">
            <div className="rounded-2xl bg-purple-50/60 px-4 py-4 text-center">
              <p className="text-[14px] font-medium text-zinc-700">{error}</p>
              <button
                type="button"
                onClick={() => void fetchComments(1)}
                className="mt-3 inline-flex h-11 items-center rounded-xl bg-purple-700 px-5 text-[13px] font-bold text-white"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {data && (
          <>
            {error && (
              <div className="mx-5 mb-4 rounded-xl border border-purple-100 bg-purple-50/60 px-3 py-2.5 text-[13px] text-zinc-700 sm:mx-6">
                {error}
              </div>
            )}
            {previewComments.length === 0 ? (
              <div className="px-5 pb-10 pt-4 text-center sm:px-6">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                  <FiMessageCircle size={18} />
                </div>
                <h3
                  className={`${fredoka.className} mt-3 text-[15px] font-bold text-zinc-900`}
                >
                  No comments yet
                </h3>
                <p className="mt-1 text-[13px] text-zinc-500">
                  Supporter comments will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-purple-50 border-t border-purple-50">
                {previewComments.slice(0, 5).map((comment) => (
                  <CommentCard key={comment.id} comment={comment} />
                ))}
              </div>
            )}
            {data.summary.total_comments > 5 && (
              <div className="border-t border-purple-50 p-4">
                <button
                  type="button"
                  onClick={openModal}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 text-[14px] font-bold text-white"
                >
                  View all {data.summary.total_comments} comments
                  <FiArrowRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* All comments — bottom sheet on mobile, dialog on desktop */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-100 flex items-end justify-center bg-purple-950/40 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-comments-modal-title"
            className={`flex w-full max-w-3xl flex-col overflow-hidden bg-white shadow-2xl transition-all duration-200 ${
              isCollapsed
                ? "max-h-22 rounded-t-[20px] sm:rounded-[20px]"
                : "max-h-[92vh] rounded-t-[20px] pb-22 sm:max-h-[88vh] sm:rounded-[20px] sm:pb-0"
            }`}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-purple-50 px-5 py-4">
              <div className="min-w-0 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                  <FiMessageCircle size={18} />
                </div>
                <div className="min-w-0">
                  <h2
                    id="campaign-comments-modal-title"
                    className={`${fredoka.className} truncate text-[16px] font-bold text-zinc-900`}
                  >
                    All campaign comments
                  </h2>
                  <p className="mt-0.5 text-[12px] text-zinc-500">
                    {data?.summary.total_comments ?? 0} comments from supporters
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCollapsed((current) => !current)}
                  aria-label={
                    isCollapsed ? "Expand comments" : "Collapse comments"
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-100 text-zinc-600"
                >
                  {isCollapsed ? (
                    <FiChevronDown size={18} />
                  ) : (
                    <FiChevronUp size={18} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close comments"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-700 text-white"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            {!isCollapsed && (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  {loading && !data ? (
                    <Skeleton />
                  ) : error && !data ? (
                    <div className="p-6 text-center">
                      <p className="text-[14px] font-medium text-zinc-700">
                        {error}
                      </p>
                      <button
                        type="button"
                        onClick={() => void fetchComments(1)}
                        className="mt-4 inline-flex h-11 items-center rounded-xl bg-purple-700 px-5 text-[13px] font-bold text-white"
                      >
                        Try again
                      </button>
                    </div>
                  ) : data && data.comments.length === 0 ? (
                    <div className="p-10 text-center text-[14px] text-zinc-500">
                      No comments found.
                    </div>
                  ) : (
                    <>
                      {error && (
                        <div className="mx-5 mt-4 rounded-xl border border-purple-100 bg-purple-50/60 px-3 py-2.5 text-[13px] text-zinc-700">
                          {error}
                        </div>
                      )}
                      <div className="divide-y divide-purple-50">
                        {data?.comments.map((comment) => (
                          <CommentCard key={comment.id} comment={comment} />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {pagination && pagination.total_pages > 1 && (
                  <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-purple-50 px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-[13px] text-zinc-500">
                      Page {pagination.current_page} of {pagination.total_pages}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!pagination.has_previous || loading}
                        onClick={() => void fetchComments(page - 1)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-purple-100 px-4 text-[13px] font-bold text-purple-700 disabled:opacity-40 sm:flex-none"
                      >
                        <FiArrowLeft size={15} /> Previous
                      </button>
                      <button
                        type="button"
                        disabled={!pagination.has_next || loading}
                        onClick={() => void fetchComments(page + 1)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-700 px-4 text-[13px] font-bold text-white disabled:opacity-40 sm:flex-none"
                      >
                        Next <FiArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
