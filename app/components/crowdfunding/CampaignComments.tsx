"use client";

import { useCallback, useEffect, useState } from "react";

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
  campaign: {
    id: number;
    name: string;
    slug: string;
  };
  summary: {
    total_comments: number;
  };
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

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function CommentCard({ comment }: { comment: CampaignCommentItem }) {
  const isReply = comment.parent_id !== null;

  return (
    <article className={`p-5 ${isReply ? "bg-gray-50/70 pl-8 sm:pl-12" : ""}`}>
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-gray-900">
              {comment.contributor.name}
            </h3>

            {comment.contributor.is_anonymous && (
              <span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600">
                Anonymous
              </span>
            )}

            {isReply && (
              <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                Reply
              </span>
            )}
          </div>

          <p className="mt-1 text-xs text-gray-400">
            {formatCommentDate(comment.created_at)}
          </p>
        </div>

        <span className="text-xs text-gray-400">Comment #{comment.id}</span>
      </div>

      <p className="mt-4 whitespace-pre-wrap wrap-break-words text-base leading-7 text-gray-700">
        {comment.message}
      </p>

      {isReply && (
        <p className="mt-3 text-xs text-gray-400">
          Reply to comment #{comment.parent_id}
        </p>
      )}
    </article>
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
      if (background) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/comments/?page=${requestedPage}&page_size=5`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          },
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

        // Keep the dashboard preview on the first page.
        if (requestedPage === 1) {
          setPreviewComments(commentsData.comments);
        }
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
      `wss://api.tippified.com/ws/crowdfunding/${encodeURIComponent(
        campaignSlug,
      )}/`,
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

    if (page !== 1) {
      void fetchComments(1);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setIsCollapsed(false);
  };

  const pagination = data?.pagination;

  return (
    <>
      <section className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white">
        {/* Dashboard heading */}
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Campaign comments
            </h2>

            <p className="mt-1 text-base text-gray-500">
              Read messages and replies from your supporters.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {data && (
              <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700">
                {data.summary.total_comments}{" "}
                {data.summary.total_comments === 1 ? "comment" : "comments"}
              </span>
            )}

            <button
              type="button"
              onClick={() => void fetchComments(1, true)}
              disabled={refreshing}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-base font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading && !data && (
          <div className="space-y-4 p-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-xl border border-gray-100 p-4"
              >
                <div className="h-4 w-32 rounded bg-gray-200" />
                <div className="mt-4 h-4 w-full rounded bg-gray-100" />
                <div className="mt-2 h-4 w-3/4 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && !data && (
          <div className="p-6">
            <p className="text-base text-red-600">{error}</p>

            <button
              type="button"
              onClick={() => void fetchComments(1)}
              className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 text-base font-semibold text-white hover:bg-gray-700"
            >
              Try again
            </button>
          </div>
        )}

        {/* Dashboard preview */}
        {data && (
          <>
            {error && (
              <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-base text-red-700">
                {error}
              </div>
            )}

            {previewComments.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <h3 className="font-semibold text-gray-900">No comments yet</h3>

                <p className="mt-2 text-base text-gray-500">
                  Supporter comments will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {previewComments.slice(0, 5).map((comment) => (
                  <CommentCard key={comment.id} comment={comment} />
                ))}
              </div>
            )}

            {/* View all comments */}
            {data.summary.total_comments > 5 && (
              <div className="border-t border-gray-100 p-4">
                <button
                  type="button"
                  onClick={openModal}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-50 px-4 py-3 font-semibold text-purple-700 transition hover:bg-purple-100"
                >
                  View all {data.summary.total_comments} comments
                  <span aria-hidden="true" className="text-xl">
                    →
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* All comments modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-gray-950/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-comments-modal-title"
            className={`flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl transition-all duration-200 ${
              isCollapsed ? "max-h-25" : "max-h-[88vh]"
            }`}
          >
            {/* Modal header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div className="min-w-0">
                <h2
                  id="campaign-comments-modal-title"
                  className="text-lg font-bold text-gray-900"
                >
                  All campaign comments
                </h2>

                <p className="mt-1 text-[13px] text-gray-500">
                  {data?.summary.total_comments ?? 0} comments from your
                  supporters
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {/* Collapse */}
                <button
                  type="button"
                  onClick={() => setIsCollapsed((current) => !current)}
                  aria-label={
                    isCollapsed ? "Expand comments" : "Collapse comments"
                  }
                  title={isCollapsed ? "Expand" : "Collapse"}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-xl text-gray-600 transition hover:bg-gray-100"
                >
                  {isCollapsed ? "⌄" : "⌃"}
                </button>

                {/* Close */}
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close comments"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-xl text-gray-600 transition hover:bg-red-50 hover:text-red-600"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Modal content */}
            {!isCollapsed && (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  {loading && !data ? (
                    <div className="space-y-4 p-5">
                      <div className="animate-pulse space-y-3">
                        <div className="h-4 w-32 rounded bg-gray-200" />
                        <div className="h-4 w-full rounded bg-gray-100" />
                        <div className="h-4 w-3/4 rounded bg-gray-100" />
                      </div>
                    </div>
                  ) : error && !data ? (
                    <div className="p-6 text-center">
                      <p className="text-base text-red-600">{error}</p>
                      <button
                        type="button"
                        onClick={() => void fetchComments(1)}
                        className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 font-semibold text-white"
                      >
                        Try again
                      </button>
                    </div>
                  ) : data && data.comments.length === 0 ? (
                    <div className="p-10 text-center text-base text-gray-500">
                      No comments found.
                    </div>
                  ) : (
                    <>
                      {error && (
                        <div className="bg-red-50 px-5 py-3 text-base text-red-700">
                          {error}
                        </div>
                      )}

                      <div className="divide-y divide-gray-100">
                        {data?.comments.map((comment) => (
                          <CommentCard key={comment.id} comment={comment} />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Modal pagination */}
                {pagination && pagination.total_pages > 1 && (
                  <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-base text-gray-500">
                      Page {pagination.current_page} of {pagination.total_pages}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!pagination.has_previous || loading}
                        onClick={() => void fetchComments(page - 1)}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-base font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>

                      <button
                        type="button"
                        disabled={!pagination.has_next || loading}
                        onClick={() => void fetchComments(page + 1)}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-base font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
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
