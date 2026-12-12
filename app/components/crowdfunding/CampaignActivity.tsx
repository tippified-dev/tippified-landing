"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiActivity,
  FiArrowLeft,
  FiArrowRight,
  FiChevronDown,
  FiChevronUp,
  FiEye,
  FiRefreshCw,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { bricolage, fredoka } from "../../font";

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
  campaign: { id: number; name: string; slug: string; currency: string };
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
  if (!Number.isFinite(numericAmount)) return `${currency} 0.00`;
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
  if (Number.isNaN(parsedDate.getTime())) return "Not available";
  return parsedDate.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-[12px] font-bold capitalize text-purple-800">
      <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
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
    <div className="rounded-2xl border border-purple-100 bg-white p-4">
      <p className="text-[12px] font-semibold text-zinc-500">{label}</p>
      <p
        className={`${fredoka.className} mt-2 wrap-break-words text-[20px] font-bold leading-none text-zinc-900`}
      >
        {value}
      </p>
      <p className="mt-2 text-[12px] leading-4 text-zinc-400">{description}</p>
    </div>
  );
}

function useCountUp(targetValue: number) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const target = Math.max(0, Math.floor(targetValue || 0));
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let animationFrame = 0;
    if (prefersReducedMotion) {
      animationFrame = window.requestAnimationFrame(() => setCount(target));
      return () => window.cancelAnimationFrame(animationFrame);
    }
    const startTime = performance.now();
    const duration = 1100;
    const animate = (currentTime: number) => {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(target * easedProgress));
      if (progress < 1) animationFrame = window.requestAnimationFrame(animate);
    };
    animationFrame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(animationFrame);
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
    <div className="rounded-[20px] border border-purple-100 bg-white p-5 shadow-[0_8px_30px_rgba(109,40,217,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-zinc-500">{title}</p>
          <p
            className={`${fredoka.className} mt-2 text-[28px] font-bold leading-none tracking-tight text-zinc-900`}
          >
            {formatNumber(animatedValue)}
          </p>
          <p className="mt-2 text-[13px] leading-5 text-zinc-500">
            {description}
          </p>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
          {icon === "views" ? <FiEye size={19} /> : <FiUsers size={19} />}
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 py-3">
      <span className="text-[11px] font-bold uppercase tracking-[1px] text-zinc-400">
        {label}
      </span>
      <span className="wrap-break-words text-[14px] font-semibold leading-5 text-zinc-900">
        {value}
      </span>
    </div>
  );
}

function TransactionDetails({
  transaction,
}: {
  transaction: CampaignTransaction;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const contributorName = transaction.contribution.is_anonymous
    ? "Anonymous supporter"
    : transaction.contribution.donor_name || "Supporter";

  return (
    <article className="overflow-hidden rounded-[20px] border border-purple-100 bg-white">
      {/* Card header — always visible */}
      <button
        type="button"
        onClick={() => setIsCollapsed((current) => !current)}
        aria-expanded={!isCollapsed}
        aria-label={
          isCollapsed
            ? "Expand transaction details"
            : "Collapse transaction details"
        }
        className="flex w-full items-center justify-between gap-3 p-5 text-left"
      >
        <div className="min-w-0">
          <p
            className={`${fredoka.className} truncate text-[16px] font-bold text-zinc-900`}
          >
            {contributorName}
          </p>
          <p className="mt-1 truncate font-mono text-[12px] text-zinc-400">
            {transaction.reference}
          </p>
          <p
            className={`${fredoka.className} mt-2 text-[16px] font-bold text-zinc-900`}
          >
            {formatCurrency(transaction.amount, transaction.currency)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge status={transaction.status} />
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-100 text-zinc-600">
            {isCollapsed ? (
              <FiChevronDown size={17} />
            ) : (
              <FiChevronUp size={17} />
            )}
          </span>
        </div>
      </button>

      {/* Card body — collapsible, same as comments modal */}
      {!isCollapsed && (
        <div className="px-5 pb-5">
          <div className="rounded-2xl bg-purple-50/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[1px] text-purple-700">
              Transaction amount
            </p>
            <p
              className={`${fredoka.className} mt-1 text-[22px] font-bold text-zinc-900`}
            >
              {formatCurrency(transaction.amount, transaction.currency)}
            </p>
          </div>

          <div className="mt-2 grid gap-x-5 sm:grid-cols-2">
            <DetailRow
              label="Payment provider"
              value={transaction.provider || "Not available"}
            />
            <DetailRow
              label="Provider reference"
              value={transaction.provider_reference || "Not available"}
            />
            <DetailRow
              label="Contribution reference"
              value={transaction.contribution.reference}
            />
            <div className="py-3">
              <span className="text-[11px] font-bold uppercase tracking-[1px] text-zinc-400">
                Contribution status
              </span>
              <div className="mt-2">
                <StatusBadge status={transaction.contribution.status} />
              </div>
            </div>
            <DetailRow
              label="Created"
              value={formatDate(transaction.created_at)}
            />
            <DetailRow
              label="Last updated"
              value={formatDate(transaction.updated_at)}
            />
            <DetailRow
              label="Payment date"
              value={formatDate(transaction.paid_at)}
            />
            <DetailRow
              label="Contribution date"
              value={formatDate(transaction.contribution.created_at)}
            />
          </div>

          {transaction.contribution.message && (
            <div className="mt-3 rounded-2xl border border-purple-100 bg-purple-50/40 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[1px] text-zinc-400">
                Supporter message
              </p>
              <p className="mt-2 whitespace-pre-wrap wrap-break-words text-[14px] leading-6 text-zinc-600">
                {transaction.contribution.message}
              </p>
            </div>
          )}

          {transaction.failure_reason && (
            <div className="mt-3 rounded-2xl border border-purple-100 bg-purple-50/60 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[1px] text-purple-700">
                Payment failure reason
              </p>
              <p className="mt-2 whitespace-pre-wrap wrap-break-words text-[14px] leading-6 text-zinc-700">
                {transaction.failure_reason}
              </p>
            </div>
          )}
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
      if (isBackgroundRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/my-campaigns/${campaignId}/transactions/?page=${requestedPage}&page_size=6`,
          { method: "GET", credentials: "include", cache: "no-store" },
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
        if (currentRequest !== requestNumber.current) return;
        const transactionData = result as TransactionsResponse;
        setData(transactionData);
        setPage(transactionData.pagination.current_page);
        if (requestedPage === 1) {
          setPreviewTransactions(transactionData.transactions);
        }
      } catch (err: unknown) {
        if (currentRequest !== requestNumber.current) return;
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

  useEffect(() => {
    void fetchTransactions(1);
  }, [fetchTransactions]);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryCount = 0;
    let disposed = false;
    const connect = () => {
      if (disposed) return;
      setConnectionStatus(retryCount === 0 ? "connecting" : "reconnecting");
      socket = new WebSocket(
        `wss://api.tippified.com/ws/crowdfunding/${encodeURIComponent(campaignSlug)}/`,
      );
      socket.onopen = () => {
        retryCount = 0;
        setConnectionStatus("connected");
      };
      socket.onmessage = (message: MessageEvent<string>) => {
        try {
          const payload: { event?: string; data?: unknown } = JSON.parse(
            message.data,
          );
          if (payload.event === "contribution.created") {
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
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.close();
      }
    };
  }, [campaignSlug, fetchTransactions]);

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
      <section className={`${bricolage.className} space-y-4`}>
        <div className="animate-pulse space-y-4">
          <div className="h-5 w-44 rounded-full bg-purple-100" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="h-28 rounded-[20px] bg-purple-50" />
            <div className="h-28 rounded-[20px] bg-purple-50" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-purple-50" />
            ))}
          </div>
          <div className="h-44 rounded-[20px] bg-purple-50" />
        </div>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section
        className={`${bricolage.className} rounded-[20px] border border-purple-100 bg-white p-5 shadow-[0_8px_30px_rgba(109,40,217,0.06)]`}
      >
        <h2
          className={`${fredoka.className} text-[17px] font-bold text-zinc-900`}
        >
          Campaign activity
        </h2>
        <p className="mt-2 text-[14px] text-zinc-700">{error}</p>
        <button
          type="button"
          onClick={() => void fetchTransactions(1)}
          className="mt-4 inline-flex h-11 items-center rounded-xl bg-purple-700 px-5 text-[13px] font-bold text-white"
        >
          Try again
        </button>
      </section>
    );
  }

  return (
    <>
      <section className={`${bricolage.className} space-y-4`}>
        {/* Heading */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
              <FiActivity size={18} />
            </div>
            <div>
              <h2
                className={`${fredoka.className} text-[17px] font-bold leading-6 text-zinc-900`}
              >
                Campaign activity
              </h2>
              <p className="mt-0.5 text-[13px] leading-5 text-zinc-500">
                Reach, contributions and payments.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1.5 text-[12px] font-bold text-purple-800">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connectionStatus === "connected"
                    ? "bg-purple-600"
                    : "animate-pulse bg-purple-300"
                }`}
              />
              {connectionStatus === "connected" && "Live"}
              {connectionStatus === "connecting" && "Connecting"}
              {connectionStatus === "reconnecting" && "Reconnecting"}
              {connectionStatus === "unavailable" && "Live unavailable"}
            </span>
            <button
              type="button"
              onClick={() => void fetchTransactions(1, true)}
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

        {/* Reach */}
        <div className="grid gap-3 sm:grid-cols-2">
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

        {/* Summary */}
        {summary && (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <SummaryCard
              label="Total raised"
              value={formatCurrency(
                summary.total_raised,
                summary.campaign_currency,
              )}
              description="Successfully collected"
            />
            <SummaryCard
              label="Successful"
              value={summary.successful_contributions.reduce(
                (total, item) => total + item.count,
                0,
              )}
              description="Confirmed contributions"
            />
            <SummaryCard
              label="Pending"
              value={summary.pending_contributions}
              description="Awaiting confirmation"
            />
            <SummaryCard
              label="Failed"
              value={summary.failed_contributions}
              description="Did not complete"
            />
          </div>
        )}

        {/* By currency */}
        {summary && summary.successful_contributions.length > 0 && (
          <div className="rounded-[20px] border border-purple-100 bg-white p-5 shadow-[0_8px_30px_rgba(109,40,217,0.06)]">
            <h3
              className={`${fredoka.className} text-[15px] font-bold text-zinc-900`}
            >
              Successful contributions by currency
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {summary.successful_contributions.map((item) => (
                <div
                  key={item.currency}
                  className="rounded-2xl bg-purple-50/60 p-4"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[1px] text-zinc-500">
                    {item.currency}
                  </p>
                  <p
                    className={`${fredoka.className} mt-1.5 text-[18px] font-bold text-zinc-900`}
                  >
                    {formatCurrency(item.total_amount, item.currency)}
                  </p>
                  <p className="mt-1 text-[13px] text-zinc-500">
                    {item.count}{" "}
                    {item.count === 1 ? "contribution" : "contributions"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent transactions */}
        <div className="overflow-hidden rounded-[20px] border border-purple-100 bg-white shadow-[0_8px_30px_rgba(109,40,217,0.06)]">
          <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-4 sm:p-6 sm:pb-4">
            <div>
              <h3
                className={`${fredoka.className} text-[15px] font-bold text-zinc-900`}
              >
                Recent transactions
              </h3>
              <p className="mt-0.5 text-[13px] text-zinc-500">
                Latest {transactions.length}
                {summary ? ` of ${summary.total_transactions}` : ""}
              </p>
            </div>
            {summary && summary.total_transactions > 6 && (
              <button
                type="button"
                onClick={openTransactionsModal}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-purple-700 px-4 text-[13px] font-bold text-white"
              >
                View all <FiArrowRight size={15} />
              </button>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-4 rounded-xl border border-purple-100 bg-purple-50/60 px-3 py-2.5 text-[13px] text-zinc-700 sm:mx-6">
              {error}
            </div>
          )}

          {transactions.length === 0 ? (
            <div className="px-5 pb-10 pt-4 text-center">
              <h4
                className={`${fredoka.className} text-[15px] font-bold text-zinc-900`}
              >
                No transactions yet
              </h4>
              <p className="mt-1 text-[13px] text-zinc-500">
                Contributions will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile: cards */}
              <div className="space-y-3 p-4 pt-2 sm:hidden">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="rounded-2xl border border-purple-100 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-zinc-900">
                          {transaction.contribution.is_anonymous
                            ? "Anonymous supporter"
                            : transaction.contribution.donor_name ||
                              "Supporter"}
                        </p>
                        <p className="mt-0.5 text-[12px] text-zinc-400">
                          {formatDate(
                            transaction.paid_at || transaction.created_at,
                          )}
                        </p>
                      </div>
                      <StatusBadge status={transaction.status} />
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <p
                        className={`${fredoka.className} text-[17px] font-bold text-zinc-900`}
                      >
                        {formatCurrency(
                          transaction.amount,
                          transaction.currency,
                        )}
                      </p>
                      <p className="truncate text-[12px] capitalize text-zinc-500">
                        {transaction.provider}
                      </p>
                    </div>
                    {transaction.contribution.message && (
                      <p className="mt-2 line-clamp-2 text-[13px] leading-5 text-zinc-500">
                        {transaction.contribution.message}
                      </p>
                    )}
                    <p className="mt-2 truncate font-mono text-[11px] text-zinc-400">
                      {transaction.provider_reference || transaction.reference}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop: table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-180 text-left">
                  <thead>
                    <tr className="border-y border-purple-50 text-[11px] font-bold uppercase tracking-[1px] text-zinc-400">
                      <th className="px-6 py-3">Contributor</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Provider</th>
                      <th className="px-5 py-3">Reference</th>
                      <th className="px-5 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-50">
                    {transactions.map((transaction) => (
                      <tr key={transaction.id} className="text-[14px]">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-zinc-900">
                            {transaction.contribution.is_anonymous
                              ? "Anonymous supporter"
                              : transaction.contribution.donor_name ||
                                "Supporter"}
                          </p>
                          {!transaction.contribution.is_anonymous &&
                            transaction.contribution.message && (
                              <p className="mt-0.5 max-w-45 truncate text-[12px] text-zinc-400">
                                {transaction.contribution.message}
                              </p>
                            )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-bold text-zinc-900">
                          {formatCurrency(
                            transaction.amount,
                            transaction.currency,
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={transaction.status} />
                        </td>
                        <td className="px-5 py-4 capitalize text-zinc-600">
                          {transaction.provider}
                        </td>
                        <td className="px-5 py-4">
                          <p
                            className="max-w-35 truncate font-mono text-[12px] text-zinc-500"
                            title={
                              transaction.provider_reference ||
                              transaction.reference
                            }
                          >
                            {transaction.provider_reference ||
                              transaction.reference}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-zinc-600">
                          {formatDate(
                            transaction.paid_at || transaction.created_at,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Full history — bottom sheet on mobile */}
      {isTransactionsModalOpen && (
        <div
          className="fixed inset-0 z-100 flex items-end justify-center bg-purple-950/40 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeTransactionsModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="transactions-modal-title"
            className={`flex w-full max-w-4xl flex-col overflow-hidden bg-white shadow-2xl transition-all duration-200 ${
              isCollapsed
                ? "max-h-22 rounded-t-[20px] sm:rounded-[20px]"
                : "max-h-[92vh] rounded-t-[20px] pb-22 sm:max-h-[90vh] sm:rounded-[20px] sm:pb-0"
            }`}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-purple-50 px-5 py-4">
              <div className="min-w-0 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                  <FiActivity size={18} />
                </div>
                <div className="min-w-0">
                  <h2
                    id="transactions-modal-title"
                    className={`${fredoka.className} text-[16px] font-bold text-zinc-900`}
                  >
                    All transactions
                  </h2>
                  <p className="mt-0.5 text-[12px] text-zinc-500">
                    {pagination?.total_items ?? 0} payment transactions
                  </p>
                </div>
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
                  onClick={closeTransactionsModal}
                  aria-label="Close transactions"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-700 text-white"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            {!isCollapsed && (
              <>
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-white p-4 sm:p-5">
                  {loading && !data ? (
                    <div className="animate-pulse space-y-3">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="h-44 rounded-[20px] bg-purple-50"
                        />
                      ))}
                    </div>
                  ) : error && !data ? (
                    <div className="rounded-2xl border border-purple-100 p-8 text-center">
                      <p className="text-[14px] font-medium text-zinc-700">
                        {error}
                      </p>
                      <button
                        type="button"
                        onClick={() => void fetchTransactions(1)}
                        className="mt-4 inline-flex h-11 items-center rounded-xl bg-purple-700 px-5 text-[13px] font-bold text-white"
                      >
                        Try again
                      </button>
                    </div>
                  ) : transactions.length === 0 &&
                    !data?.transactions.length ? (
                    <div className="rounded-2xl border border-purple-100 p-10 text-center text-[14px] text-zinc-500">
                      No transactions found.
                    </div>
                  ) : (
                    <>
                      {error && (
                        <div className="rounded-xl border border-purple-100 bg-purple-50/60 px-3 py-2.5 text-[13px] text-zinc-700">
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

                {pagination && pagination.total_pages > 1 && (
                  <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-purple-50 px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-[13px] text-zinc-500">
                      Page {pagination.current_page} of {pagination.total_pages}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!pagination.has_previous || loading}
                        onClick={() => void fetchTransactions(page - 1)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-purple-100 px-4 text-[13px] font-bold text-purple-700 disabled:opacity-40 sm:flex-none"
                      >
                        <FiArrowLeft size={15} /> Previous
                      </button>
                      <button
                        type="button"
                        disabled={!pagination.has_next || loading}
                        onClick={() => void fetchTransactions(page + 1)}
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
