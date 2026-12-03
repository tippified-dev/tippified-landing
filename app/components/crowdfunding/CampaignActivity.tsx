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

export default function CampaignActivity({
  campaignId,
  campaignSlug,
}: CampaignActivityProps) {
  const [data, setData] = useState<TransactionsResponse | null>(null);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [connectionStatus, setConnectionStatus] = useState<
    "connecting" | "connected" | "reconnecting" | "unavailable"
  >("connecting");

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
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/transactions/?page=${requestedPage}&page_size=10`,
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

  // Initial load and pagination.
  useEffect(() => {
    void fetchTransactions(page);
  }, [page, fetchTransactions]);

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
            // Always bring the organizer back to the newest transactions.
            setPage((currentPage) => {
              if (currentPage === 1) {
                void fetchTransactions(1, true);
                return currentPage;
              }

              return 1;
            });
          }
        } catch {
          // Ignore malformed or unrelated WebSocket messages.
        }
      };

      socket.onclose = (event: CloseEvent) => {
        if (disposed) return;

        // The backend uses 4404 when a campaign is not publicly available.
        // The REST transaction endpoint remains available to its owner.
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

  const summary = data?.summary;
  const transactions = data?.transactions ?? [];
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

        <p className="mt-3 text-sm text-red-600">{error}</p>

        <button
          type="button"
          onClick={() => void fetchTransactions(1)}
          className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
        >
          Try again
        </button>
      </section>
    );
  }

  return (
    <section className="mt-8 space-y-6">
      {/* Section heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Campaign activity</h2>

          <p className="mt-1 text-sm text-gray-500">
            Monitor contributions and payment transactions.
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
            onClick={() => void fetchTransactions(page, true)}
            disabled={refreshing}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Summary cards */}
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

                <p className="mt-1 text-sm text-gray-500">
                  {item.count}{" "}
                  {item.count === 1 ? "contribution" : "contributions"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaction table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-col justify-between gap-2 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold text-gray-900">
              Contribution transactions
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {pagination?.total_items ?? 0} payment transactions
            </p>
          </div>
        </div>

        {error && (
          <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {transactions.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <h4 className="font-semibold text-gray-900">No transactions yet</h4>

            <p className="mt-2 text-sm text-gray-500">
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
                    className="text-sm transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {transaction.contribution.donor_name || "Supporter"}
                      </p>

                      {transaction.contribution.is_anonymous && (
                        <p className="mt-1 text-xs text-gray-500">
                          Anonymous contribution
                        </p>
                      )}

                      {!transaction.contribution.is_anonymous &&
                        transaction.contribution.message && (
                          <p className="mt-1 max-w-55 truncate text-xs text-gray-500">
                            {transaction.contribution.message}
                          </p>
                        )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                      {formatCurrency(transaction.amount, transaction.currency)}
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
      </div>
    </section>
  );
}
