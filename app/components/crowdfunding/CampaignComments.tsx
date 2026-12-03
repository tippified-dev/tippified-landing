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

export default function CampaignComments({
  campaignId,
  campaignSlug,
}: CampaignCommentsProps) {
  const [data, setData] = useState<CommentsResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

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
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/comments/?page=${requestedPage}&page_size=10`,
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
    void fetchComments(page);
  }, [page, fetchComments]);

  useEffect(() => {
    if (!campaignSlug) return;

    const socket = new WebSocket(
      `wss://api.tippified.com/ws/crowdfunding/${encodeURIComponent(
        campaignSlug,
      )}/`,
    );

    socket.onmessage = (message) => {
      try {
        const payload = JSON.parse(message.data);

        if (payload.event === "comment.created") {
          fetchComments(1, true);
        }
      } catch (error) {
        console.error("Failed to process campaign comment event:", error);
      }
    };

    socket.onerror = (error) => {
      console.error("Campaign comments WebSocket error:", error);
    };

    return () => {
      socket.close();
    };
  }, [campaignSlug, fetchComments]);

  const comments = data?.comments ?? [];
  const pagination = data?.pagination;

  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Campaign comments</h2>

          <p className="mt-1 text-sm text-gray-500">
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
            onClick={() => void fetchComments(page, true)}
            disabled={refreshing}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && !data && (
        <div className="space-y-4 p-5">
          {Array.from({ length: 4 }).map((_, index) => (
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
          <p className="text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => void fetchComments(1)}
            className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
          >
            Try again
          </button>
        </div>
      )}

      {/* Comments */}
      {data && (
        <>
          {error && (
            <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {comments.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <h3 className="font-semibold text-gray-900">No comments yet</h3>

              <p className="mt-2 text-sm text-gray-500">
                Supporter comments will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {comments.map((comment) => {
                const isReply = comment.parent_id !== null;

                return (
                  <article
                    key={comment.id}
                    className={`p-5 ${
                      isReply ? "bg-gray-50/70 pl-8 sm:pl-12" : ""
                    }`}
                  >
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

                      <span className="text-xs text-gray-400">
                        Comment #{comment.id}
                      </span>
                    </div>

                    <p className="mt-4 whitespace-pre-wrap wrap-break-words text-sm leading-7 text-gray-700">
                      {comment.message}
                    </p>

                    {isReply && (
                      <p className="mt-3 text-xs text-gray-400">
                        Reply to comment #{comment.parent_id}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {pagination && pagination.total_pages > 1 && (
            <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-gray-500">
                Page {pagination.current_page} of {pagination.total_pages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.has_previous || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={!pagination.has_next || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
