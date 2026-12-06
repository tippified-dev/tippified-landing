"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SuccessfulContributionSummary {
  currency: string;
  total_amount: string;
  count: number;
}

interface CampaignTransactionSummary {
  total_raised: string;
  campaign_currency: string;
  successful_contributions: SuccessfulContributionSummary[];
  successful_payment_transactions: number;
  pending_contributions: number;
  failed_contributions: number;
  total_transactions: number;
}

interface CampaignTransaction {
  id: number;
  reference: string;
  provider_reference: string | null;
  provider: string;
  amount: string;
  currency: string;
  status: "pending" | "successful" | "failed" | "abandoned" | "refunded";
  failure_reason: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  contribution: {
    id: number;
    reference: string;
    donor_name: string;
    is_anonymous: boolean;
    message: string | null;
    amount: string;
    currency: string;
    status: string;
    paid_at: string | null;
    created_at: string;
  };
}

interface TransactionPagination {
  current_page: number;
  page_size: number;
  total_pages: number;
  total_items: number;
  has_next: boolean;
  has_previous: boolean;
}

interface TransactionsResponse {
  success: boolean;
  campaign: {
    id: number;
    name: string;
    slug: string;
    currency: string;
  };
  summary: CampaignTransactionSummary;
  transactions: CampaignTransaction[];
  pagination: TransactionPagination;
}

interface CampaignActivityProps {
  campaignId: number;
  campaignSlug: string;
  viewCount: number;
  uniqueViewCount: number;
}

const API_BASE_URL = "https://api.tippified.com";

function formatCurrency(amount: string | number, currency: string) {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return `${currency} 0.00`;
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

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-NG").format(
    Number.isFinite(value) ? value : 0,
  );
}

function formatDate(date: string | null) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    successful: "bg-green-50 text-green-700 border-green-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    processing: "bg-blue-50 text-blue-700 border-blue-200",
    failed: "bg-red-50 text-red-700 border-red-200",
    abandoned: "bg-gray-100 text-gray-600 border-gray-200",
    refunded: "bg-purple-50 text-purple-700 border-purple-200",
  };

  const className =
    styles[status] ?? "bg-gray-100 text-gray-600 border-gray-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${className}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <p className="text-sm font-medium text-gray-500">{label}</p>

      <p className="mt-3 wrap-break-words text-2xl font-bold text-gray-900">
        {value}
      </p>

      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}

// Animated number counter.
function useCountUp(targetValue: number) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const target = Math.max(0, Math.floor(targetValue || 0));
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let animationFrame = 0;

    if (prefersReducedMotion) {
      animationFrame = window.requestAnimationFrame(() => {
        setCount(target);
      });

      return () => {
        window.cancelAnimationFrame(animationFrame);
      };
    }

    const startTime = performance.now();
    const duration = 1100;

    const animate = (currentTime: number) => {
      const progress = Math.min((currentTime - startTime) / duration, 1);

      const easedProgress = 1 - Math.pow(1 - progress, 4);

      setCount(Math.floor(target * easedProgress));

      if (progress < 1) {
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
    };
  }, [targetValue]);

  return count;
}

function AnalyticsCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: "views" | "visitors";
}) {
  const animatedValue = useCountUp(value);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium text-gray-500">{title}</p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
            {formatNumber(animatedValue)}
          </p>

          <p className="mt-2 text-base text-gray-500">{description}</p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
          {icon === "views" ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-6 w-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"
              />
              <circle cx="12" cy="12" r="3" />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-6 w-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
              />
              <circle cx="10" cy="7" r="4" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
              />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}

function TransactionDetails({
  transaction,
}: {
  transaction: CampaignTransaction;
}) {
  const contributorName = transaction.contribution.is_anonymous
    ? "Anonymous supporter"
    : transaction.contribution.donor_name || "Supporter";

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <p className="text-base font-bold text-gray-900">{contributorName}</p>

          <p className="mt-1 break-all font-mono text-xs text-gray-500">
            Transaction: {transaction.reference}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={transaction.status} />
        </div>
      </div>

      <div className="mt-5 rounded-xl bg-purple-50 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-purple-600">
          Transaction amount
        </p>

        <p className="mt-1 text-2xl font-bold text-gray-900">
          {formatCurrency(transaction.amount, transaction.currency)}
        </p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Payment provider
          </p>
          <p className="mt-1 wrap-break-words font-semibold capitalize text-gray-800">
            {transaction.provider || "Not available"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Provider reference
          </p>
          <p className="mt-1 break-all font-mono text-sm text-gray-800">
            {transaction.provider_reference || "Not available"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Contribution reference
          </p>
          <p className="mt-1 break-all font-mono text-sm text-gray-800">
            {transaction.contribution.reference}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Contribution status
          </p>
          <div className="mt-1">
            <StatusBadge status={transaction.contribution.status} />
          </div>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Transaction created
          </p>
          <p className="mt-1 text-sm text-gray-800">
            {formatDate(transaction.created_at)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Last updated
          </p>
          <p className="mt-1 text-sm text-gray-800">
            {formatDate(transaction.updated_at)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Payment date
          </p>
          <p className="mt-1 text-sm text-gray-800">
            {formatDate(transaction.paid_at)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Contribution date
          </p>
          <p className="mt-1 text-sm text-gray-800">
            {formatDate(transaction.contribution.created_at)}
          </p>
        </div>
      </div>

      {transaction.contribution.message && (
        <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            Supporter message
          </p>
          <p className="mt-2 whitespace-pre-wrap wrap-break-words text-base leading-7 text-gray-700">
            {transaction.contribution.message}
          </p>
        </div>
      )}

      {transaction.failure_reason && (
        <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
            Payment failure reason
          </p>
          <p className="mt-2 whitespace-pre-wrap wrap-break-words text-base text-red-700">
            {transaction.failure_reason}
          </p>
        </div>
      )}
    </article>
  );
}

export default function CampaignActivity({
  campaignId,
  campaignSlug,
  viewCount,
  uniqueViewCount,
}: CampaignActivityProps) {
  const [data, setData] = useState<TransactionsResponse | null>(null);
  const [previewTransactions, setPreviewTransactions] = useState<
    CampaignTransaction[]
  >([]);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [connectionStatus, setConnectionStatus] = useState<
    "connecting" | "connected" | "reconnecting" | "unavailable"
  >("connecting");

  const [isTransactionsModalOpen, setIsTransactionsModalOpen] = useState(false);

  const [isCollapsed, setIsCollapsed] = useState(false);

  const requestNumber = useRef(0);

  const fetchTransactions = useCallback(
    async (requestedPage: number, isBackgroundRefresh = false) => {
      const currentRequest = ++requestNumber.current;

      if (isBackgroundRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/transactions/?page=${requestedPage}&page_size=6`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          },
        );

        const result = (await response.json()) as
          | TransactionsResponse
          | { success: false; message?: string };

        if (!response.ok) {
          const message =
            "message" in result && result.message
              ? result.message
              : "Unable to load campaign transactions.";

          throw new Error(message);
        }

        if (currentRequest !== requestNumber.current) {
          return;
        }

        const transactionData = result as TransactionsResponse;

        setData(transactionData);
        setPage(transactionData.pagination.current_page);

        // The dashboard always keeps its first six transactions.
        if (requestedPage === 1) {
          setPreviewTransactions(transactionData.transactions);
        }
      } catch (err: unknown) {
        if (currentRequest !== requestNumber.current) {
          return;
        }

        const message =
          err instanceof Error
            ? err.message
            : "Something went wrong while loading transactions.";

        setError(message);
      } finally {
        if (currentRequest === requestNumber.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [campaignId],
  );

  // Initial load.
  useEffect(() => {
    void fetchTransactions(1);
  }, [fetchTransactions]);

  // Subscribe to the existing public campaign WebSocket.
  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryCount = 0;
    let disposed = false;

    const connect = () => {
      if (disposed) return;

      setConnectionStatus(retryCount === 0 ? "connecting" : "reconnecting");

      socket = new WebSocket(
        `wss://api.tippified.com/ws/crowdfunding/${encodeURIComponent(
          campaignSlug,
        )}/`,
      );

      socket.onopen = () => {
        retryCount = 0;
        setConnectionStatus("connected");
      };

      socket.onmessage = (message: MessageEvent<string>) => {
        try {
          const payload: {
            event?: string;
            data?: unknown;
          } = JSON.parse(message.data);

          if (payload.event === "contribution.created") {
            // Refresh the latest six transactions and summary.
            void fetchTransactions(1, true);
          }
        } catch {
          // Ignore malformed or unrelated WebSocket messages.
        }
      };

      socket.onclose = (event: CloseEvent) => {
        if (disposed) return;

        if (event.code === 4404) {
          setConnectionStatus("unavailable");
          return;
        }

        setConnectionStatus("reconnecting");

        retryCount += 1;

        const delay = Math.min(1000 * Math.pow(2, retryCount - 1), 30000);

        reconnectTimer = setTimeout(connect, delay);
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

      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;

        socket.close();
      }
    };
  }, [campaignSlug, fetchTransactions]);

  // Modal keyboard and scroll behaviour.
  useEffect(() => {
    if (!isTransactionsModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsTransactionsModalOpen(false);
        setIsCollapsed(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isTransactionsModalOpen]);

  const openTransactionsModal = () => {
    setIsCollapsed(false);
    setIsTransactionsModalOpen(true);

    // Always start the full transaction list from its newest page.
    void fetchTransactions(1);
  };

  const closeTransactionsModal = () => {
    setIsTransactionsModalOpen(false);
    setIsCollapsed(false);
  };

  const summary = data?.summary;
  const transactions = previewTransactions;
  const pagination = data?.pagination;

  if (loading && !data) {
    return (
      <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6">
        <div className="animate-pulse">
          <div className="h-6 w-48 rounded bg-gray-200" />

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-28 rounded-xl bg-gray-100" />
            ))}
          </div>

          <div className="mt-8 h-40 rounded-xl bg-gray-100" />
        </div>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-bold text-gray-900">Campaign activity</h2>

        <p className="mt-3 text-base text-red-600">{error}</p>

        <button
          type="button"
          onClick={() => void fetchTransactions(1)}
          className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 text-base font-semibold text-white hover:bg-gray-700"
        >
          Try again
        </button>
      </section>
    );
  }

  return (
    <>
      <section className="mt-8 space-y-6">
        {/* Section heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Campaign activity
            </h2>

            <p className="mt-1 text-base text-gray-500">
              Monitor your campaign reach, contributions and payments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span
                className={`h-2 w-2 rounded-full ${
                  connectionStatus === "connected"
                    ? "bg-green-500"
                    : connectionStatus === "unavailable"
                      ? "bg-gray-400"
                      : "animate-pulse bg-amber-500"
                }`}
              />

              {connectionStatus === "connected" && "Live updates connected"}
              {connectionStatus === "connecting" && "Connecting..."}
              {connectionStatus === "reconnecting" && "Reconnecting..."}
              {connectionStatus === "unavailable" && "Live updates unavailable"}
            </div>

            <button
              type="button"
              onClick={() => void fetchTransactions(1, true)}
              disabled={refreshing}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-base font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* Campaign reach analytics */}
        <div className="grid gap-4 sm:grid-cols-2">
          <AnalyticsCard
            title="Total campaign views"
            value={viewCount}
            description="Total visits to your campaign page"
            icon="views"
          />

          <AnalyticsCard
            title="Unique visitors"
            value={uniqueViewCount}
            description="Individual visitors to your campaign"
            icon="visitors"
          />
        </div>

        {/* Contribution summary cards */}
        {summary && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Total raised"
              value={formatCurrency(
                summary.total_raised,
                summary.campaign_currency,
              )}
              description="Total successfully collected"
            />

            <SummaryCard
              label="Successful contributions"
              value={summary.successful_contributions.reduce(
                (total, item) => total + item.count,
                0,
              )}
              description="Confirmed contributions"
            />

            <SummaryCard
              label="Pending contributions"
              value={summary.pending_contributions}
              description="Awaiting payment confirmation"
            />

            <SummaryCard
              label="Failed contributions"
              value={summary.failed_contributions}
              description="Contributions that did not complete"
            />
          </div>
        )}

        {/* Contribution totals by currency */}
        {summary && summary.successful_contributions.length > 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="font-bold text-gray-900">
              Successful contributions by currency
            </h3>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {summary.successful_contributions.map((item) => (
                <div key={item.currency} className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    {item.currency}
                  </p>

                  <p className="mt-2 text-xl font-bold text-gray-900">
                    {formatCurrency(item.total_amount, item.currency)}
                  </p>

                  <p className="mt-1 text-base text-gray-500">
                    {item.count}{" "}
                    {item.count === 1 ? "contribution" : "contributions"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Latest six transactions */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-gray-900">Recent transactions</h3>

              <p className="mt-1 text-base text-gray-500">
                Showing the latest {transactions.length} transactions
                {summary ? ` out of ${summary.total_transactions}` : ""}
              </p>
            </div>

            {summary && summary.total_transactions > 6 && (
              <button
                type="button"
                onClick={openTransactionsModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-50 px-4 py-2.5 font-semibold text-purple-700 transition hover:bg-purple-100"
              >
                View all transactions
                <span aria-hidden="true" className="text-xl">
                  →
                </span>
              </button>
            )}
          </div>

          {error && (
            <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-base text-red-700">
              {error}
            </div>
          )}

          {transactions.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <h4 className="font-semibold text-gray-900">
                No transactions yet
              </h4>

              <p className="mt-2 text-base text-gray-500">
                Contributions to this campaign will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-212.5 text-left">
                <thead className="bg-gray-50">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <th className="px-5 py-4">Contributor</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Payment status</th>
                    <th className="px-5 py-4">Provider</th>
                    <th className="px-5 py-4">Reference</th>
                    <th className="px-5 py-4">Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="text-base transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">
                          {transaction.contribution.is_anonymous
                            ? "Anonymous supporter"
                            : transaction.contribution.donor_name ||
                              "Supporter"}
                        </p>

                        {!transaction.contribution.is_anonymous &&
                          transaction.contribution.message && (
                            <p className="mt-1 max-w-55 truncate text-xs text-gray-500">
                              {transaction.contribution.message}
                            </p>
                          )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                        {formatCurrency(
                          transaction.amount,
                          transaction.currency,
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={transaction.status} />
                      </td>

                      <td className="px-5 py-4 capitalize text-gray-600">
                        {transaction.provider}
                      </td>

                      <td className="px-5 py-4">
                        <p
                          className="max-w-37.5 truncate font-mono text-xs text-gray-600"
                          title={
                            transaction.provider_reference ||
                            transaction.reference
                          }
                        >
                          {transaction.provider_reference ||
                            transaction.reference}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {formatDate(
                          transaction.paid_at || transaction.created_at,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Full transaction history modal */}
      {isTransactionsModalOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-gray-950/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeTransactionsModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="transactions-modal-title"
            className={`flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-gray-50 shadow-2xl transition-all duration-200 ${
              isCollapsed ? "max-h-25" : "max-h-[90vh]"
            }`}
          >
            {/* Modal heading */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-5 py-4">
              <div className="min-w-0">
                <h2
                  id="transactions-modal-title"
                  className="text-lg font-bold text-gray-900"
                >
                  All transactions
                </h2>

                <p className="mt-1 text-base text-gray-500">
                  {pagination?.total_items ?? 0} payment transactions
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCollapsed((current) => !current)}
                  aria-label={
                    isCollapsed
                      ? "Expand transactions"
                      : "Collapse transactions"
                  }
                  title={isCollapsed ? "Expand" : "Collapse"}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-xl text-gray-600 transition hover:bg-gray-100"
                >
                  {isCollapsed ? "⌄" : "⌃"}
                </button>

                <button
                  type="button"
                  onClick={closeTransactionsModal}
                  aria-label="Close transactions"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-xl text-gray-600 transition hover:bg-red-50 hover:text-red-600"
                >
                  ×
                </button>
              </div>
            </div>

            {!isCollapsed && (
              <>
                {/* Modal transaction list */}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                  {loading && !data ? (
                    <div className="animate-pulse space-y-4">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <div
                          key={index}
                          className="h-48 rounded-2xl bg-gray-200"
                        />
                      ))}
                    </div>
                  ) : error && !data ? (
                    <div className="rounded-xl bg-white p-8 text-center">
                      <p className="text-base text-red-600">{error}</p>

                      <button
                        type="button"
                        onClick={() => void fetchTransactions(1)}
                        className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 font-semibold text-white"
                      >
                        Try again
                      </button>
                    </div>
                  ) : transactions.length === 0 &&
                    !data?.transactions.length ? (
                    <div className="rounded-xl bg-white p-10 text-center text-base text-gray-500">
                      No transactions found.
                    </div>
                  ) : (
                    <>
                      {error && (
                        <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-3 text-base text-red-700">
                          {error}
                        </div>
                      )}

                      {data?.transactions.map((transaction) => (
                        <TransactionDetails
                          key={transaction.id}
                          transaction={transaction}
                        />
                      ))}
                    </>
                  )}
                </div>

                {/* Modal pagination */}
                {pagination && pagination.total_pages > 1 && (
                  <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-gray-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-base text-gray-500">
                      Page {pagination.current_page} of {pagination.total_pages}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!pagination.has_previous || loading}
                        onClick={() => void fetchTransactions(page - 1)}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-base font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>

                      <button
                        type="button"
                        disabled={!pagination.has_next || loading}
                        onClick={() => void fetchTransactions(page + 1)}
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
