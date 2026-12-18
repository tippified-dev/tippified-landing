"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  FiArrowLeft,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiMail,
  FiMapPin,
  FiPhone,
  FiRefreshCw,
  FiUsers,
  FiX,
  FiXCircle,
} from "react-icons/fi";

const API_BASE_URL = "https://api.tippified.com";

type RequestStatus = "pending" | "approved" | "rejected";
type RequestFilter = "all" | RequestStatus;

interface CampaignRequest {
  reference: string;
  full_name: string;
  phone_number: string;
  email: string;
  location: string;
  campaign_description: string;
  status: RequestStatus;
  created_at: string;
}

interface RequestCounts {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

interface RequestsResponse {
  success: boolean;
  data?: {
    requests: CampaignRequest[];
    counts: {
      all?: number;
      total?: number;
      pending: number;
      approved: number;
      rejected: number;
    };
  };
  detail?: string;
  message?: string;
}

const filters: { label: string; value: RequestFilter }[] = [
  { label: "All requests", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
];

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.split("=")[1]) : null;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function StatusBadge({ status }: { status: RequestStatus }) {
  const styles: Record<RequestStatus, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
  };

  const labels: Record<RequestStatus, string> = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export default function CampaignRequestsPage() {
  const [requests, setRequests] = useState<CampaignRequest[]>([]);
  const [counts, setCounts] = useState<RequestCounts>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const [activeFilter, setActiveFilter] = useState<RequestFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [selectedRequest, setSelectedRequest] =
    useState<CampaignRequest | null>(null);
  const [selectedDecision, setSelectedDecision] = useState<
    "approved" | "rejected" | null
  >(null);
  const [decisionLoading, setDecisionLoading] = useState(false);

  const fetchRequests = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/organisation/campaign-requests/?status=${activeFilter}`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
          },
        );

        const result: RequestsResponse = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.detail ||
              result.message ||
              "Unable to load campaign requests.",
          );
        }

        setRequests(result.data.requests || []);

        setCounts({
          total: result.data.counts.all ?? result.data.counts.total ?? 0,
          pending: result.data.counts.pending ?? 0,
          approved: result.data.counts.approved ?? 0,
          rejected: result.data.counts.rejected ?? 0,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading requests.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeFilter],
  );

  useEffect(() => {
    void fetchRequests();
  }, [fetchRequests]);

  const handleDecision = async () => {
    if (!selectedRequest || !selectedDecision) return;

    setDecisionLoading(true);
    setActionError("");

    try {
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );

      if (!csrfResponse.ok) {
        throw new Error(
          "Unable to prepare a secure request. Please try again.",
        );
      }

      const csrfToken = getCookie("csrftoken");

      if (!csrfToken) {
        throw new Error(
          "Security token unavailable. Please refresh and try again.",
        );
      }

      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organisation/campaign-requests/${selectedRequest.reference}/${selectedDecision}/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
          },
        },
      );

      const result: {
        success?: boolean;
        detail?: string;
        message?: string;
      } = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.detail ||
            result.message ||
            "Unable to update this campaign request.",
        );
      }

      setSelectedRequest(null);
      setSelectedDecision(null);

      await fetchRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setDecisionLoading(false);
    }
  };

  const openDecisionModal = (
    request: CampaignRequest,
    decision: "approved" | "rejected",
  ) => {
    setSelectedRequest(request);
    setSelectedDecision(decision);
    setActionError("");
  };

  const closeDecisionModal = () => {
    if (decisionLoading) return;

    setSelectedRequest(null);
    setSelectedDecision(null);
    setActionError("");
  };

  const countCards = [
    {
      label: "Total requests",
      value: counts.total,
      icon: FiUsers,
      color: "text-[#6D28D9]",
      background: "bg-purple-50",
    },
    {
      label: "Pending",
      value: counts.pending,
      icon: FiClock,
      color: "text-amber-600",
      background: "bg-amber-50",
    },
    {
      label: "Approved",
      value: counts.approved,
      icon: FiCheckCircle,
      color: "text-emerald-600",
      background: "bg-emerald-50",
    },
    {
      label: "Rejected",
      value: counts.rejected,
      icon: FiXCircle,
      color: "text-red-600",
      background: "bg-red-50",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9FC] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/my-campaigns"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-[#6D28D9]"
        >
          <FiArrowLeft />
          Back to dashboard
        </Link>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#7C3AED]">
              <FiFileText />
              Organisation dashboard
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
              Campaign Requests
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Review requests from individuals who would like your organisation
              to help them raise funds.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchRequests(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-purple-200 hover:text-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
          >
            <FiRefreshCw className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {countCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 sm:text-sm">
                    {card.label}
                  </span>

                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.background} ${card.color}`}
                  >
                    <Icon size={17} />
                  </span>
                </div>

                <p className="mt-4 text-2xl font-extrabold tabular-nums text-gray-900 sm:text-3xl">
                  {card.value.toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-4 pt-5 sm:px-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-gray-900">
                Submitted requests
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Review each submission and record your organisation&apos;s
                decision.
              </p>
            </div>

            <div className="-mb-px flex gap-5 overflow-x-auto">
              {filters.map((filter) => {
                const count =
                  filter.value === "all" ? counts.total : counts[filter.value];

                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setActiveFilter(filter.value)}
                    className={`flex shrink-0 items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition ${
                      activeFilter === filter.value
                        ? "border-[#7C3AED] text-[#6D28D9]"
                        : "border-transparent text-gray-400 hover:text-gray-700"
                    }`}
                  >
                    {filter.label}
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] ${
                        activeFilter === filter.value
                          ? "bg-purple-100 text-[#6D28D9]"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="m-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              <FiXCircle className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Unable to load requests</p>
                <p className="mt-1">{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchRequests()}
                  className="mt-2 font-bold underline"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="space-y-4 p-5 sm:p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-xl border border-gray-100 p-5"
                >
                  <div className="h-4 w-40 rounded bg-gray-100" />
                  <div className="mt-4 h-3 w-full max-w-md rounded bg-gray-100" />
                  <div className="mt-3 h-3 w-3/4 rounded bg-gray-100" />
                </div>
              ))}
            </div>
          ) : !error && requests.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-[#7C3AED]">
                <FiFileText size={24} />
              </div>

              <h3 className="mt-4 text-base font-bold text-gray-900">
                No campaign requests found
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                {activeFilter === "all"
                  ? "When someone submits a campaign request to your organisation, it will appear here."
                  : `There are currently no ${activeFilter} campaign requests.`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {requests.map((request) => (
                <article
                  key={request.reference}
                  className="p-4 transition hover:bg-gray-50/60 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-base font-bold text-gray-900">
                          {request.full_name}
                        </h3>
                        <StatusBadge status={request.status} />
                      </div>

                      <p className="mt-2 text-xs font-medium text-gray-400">
                        Reference: {request.reference}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <FiCalendar />
                      {formatDate(request.created_at)}
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="flex min-w-0 items-center gap-2 text-sm text-gray-600">
                      <FiMail className="shrink-0 text-gray-400" />
                      <a
                        href={`mailto:${request.email}`}
                        className="truncate hover:text-[#6D28D9]"
                      >
                        {request.email}
                      </a>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <FiPhone className="shrink-0 text-gray-400" />
                      <a
                        href={`tel:${request.phone_number}`}
                        className="hover:text-[#6D28D9]"
                      >
                        {request.phone_number}
                      </a>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <FiMapPin className="shrink-0 text-gray-400" />
                      <span>{request.location}</span>
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl bg-[#FAF9FC] p-4">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
                      Campaign description
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
                      {request.campaign_description}
                    </p>
                  </div>

                  {request.status === "pending" && (
                    <div className="mt-5 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openDecisionModal(request, "rejected")}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <FiX size={16} />
                        Reject
                      </button>

                      <button
                        type="button"
                        onClick={() => openDecisionModal(request, "approved")}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5B21B6]"
                      >
                        <FiCheck size={16} />
                        Approve
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedRequest && selectedDecision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                selectedDecision === "approved"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-red-50 text-red-600"
              }`}
            >
              {selectedDecision === "approved" ? (
                <FiCheckCircle size={23} />
              ) : (
                <FiXCircle size={23} />
              )}
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-gray-900">
              {selectedDecision === "approved"
                ? "Approve this request?"
                : "Reject this request?"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              You are about to{" "}
              <strong className="text-gray-800">
                {selectedDecision === "approved" ? "approve" : "reject"}
              </strong>{" "}
              the campaign request submitted by{" "}
              <strong className="text-gray-800">
                {selectedRequest.full_name}
              </strong>
              . The individual will receive an email notification.
            </p>

            {selectedDecision === "approved" && (
              <p className="mt-3 rounded-xl bg-purple-50 p-3 text-xs leading-5 text-purple-800">
                Approval does not automatically create a campaign. It confirms
                that your organisation has approved the request.
              </p>
            )}

            {actionError && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {actionError}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={closeDecisionModal}
                disabled={decisionLoading}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleDecision()}
                disabled={decisionLoading}
                className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  selectedDecision === "approved"
                    ? "bg-[#6D28D9] hover:bg-[#5B21B6]"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {decisionLoading
                  ? "Processing..."
                  : selectedDecision === "approved"
                    ? "Confirm approval"
                    : "Confirm rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
