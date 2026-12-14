"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

const API_BASE_URL = "https://api.tippified.com";

type PaymentStatus = "success" | "failed" | "pending";

interface Transaction {
  reference: string;
  amount: string;
  currency: string;
  payment_status: string;
  payment_date: string | null;
  card: {
    type: string | null;
    last4: string | null;
    bank: string | null;
  };
}

interface VerificationResponse {
  success: boolean;
  status: PaymentStatus;
  message: string;
  subscription_active?: boolean;
  transaction?: Transaction;
}

function PaymentConfirmationContent() {
  const searchParams = useSearchParams();

  const reference = searchParams.get("reference") || searchParams.get("trxref");

  const [status, setStatus] = useState<PaymentStatus | null>(null);
  const [message, setMessage] = useState("");
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkingAgain, setCheckingAgain] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const requestInProgress = useRef(false);

  const verifyPayment = useCallback(
    async (manual = false) => {
      if (!reference || requestInProgress.current) return;

      requestInProgress.current = true;

      if (manual) {
        setCheckingAgain(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/crowdfunding/subscription/payment-return/?reference=${encodeURIComponent(
            reference,
          )}`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
          },
        );

        const data: VerificationResponse = await response.json();

        if (!response.ok || !data.success) {
          setStatus("failed");
          setMessage(data.message || "We could not verify your payment.");
          setTransaction(null);
          setSubscriptionActive(false);
          return;
        }

        setStatus(data.status);
        setMessage(data.message);
        setTransaction(data.transaction || null);
        setSubscriptionActive(Boolean(data.subscription_active));
        setAttempts((previous) => previous + 1);
      } catch {
        setStatus("pending");
        setMessage(
          "We are having trouble confirming your payment. Please try again shortly.",
        );
      } finally {
        requestInProgress.current = false;
        setLoading(false);
        setCheckingAgain(false);
      }
    },
    [reference],
  );

  useEffect(() => {
    if (!reference) {
      setStatus("failed");
      setMessage(
        "We could not find a payment reference. Please contact support if you completed a payment.",
      );
      setLoading(false);
      return;
    }

    verifyPayment();
  }, [reference, verifyPayment]);

  // Automatically retry while the payment is still pending.
  useEffect(() => {
    if (status !== "pending" || attempts >= 10) return;

    const timer = setTimeout(() => {
      verifyPayment();
    }, 3000);

    return () => clearTimeout(timer);
  }, [status, attempts, verifyPayment]);

  const formatAmount = (amount: string, currency: string) => {
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount)) return `${currency} ${amount}`;

    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(numericAmount);
  };

  const formatDate = (date: string | null) => {
    if (!date) return "Awaiting confirmation";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Awaiting confirmation";
    }

    return new Intl.DateTimeFormat("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(parsedDate);
  };

  const dashboardUrl = "/my-campaigns";

  const isSuccess = status === "success";
  const isFailed = status === "failed";
  const isPending = status === "pending";

  return (
    <main className="min-h-screen bg-[#FAF9FF] px-4 py-12 text-[#171326] sm:px-6">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center">
        {/* BRAND */}
        <Link
          href="/"
          className="mb-10 text-3xl font-extrabold tracking-tight text-[#6C45D9]"
        >
          tippified<span className="text-[#A48AEF]">.</span>
        </Link>

        {/* LOADING */}
        {loading && (
          <div className="flex w-full flex-col items-center rounded-3xl border border-[#EEEAF8] bg-white px-6 py-12 text-center shadow-sm">
            <div className="mb-6 h-14 w-14 animate-spin rounded-full border-4 border-[#E9E1FF] border-t-[#7047D7]" />

            <h1 className="text-xl font-bold">Confirming your payment</h1>

            <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">
              Please wait while we securely verify your transaction with
              Paystack. Do not close this page.
            </p>
          </div>
        )}

        {/* SUCCESS */}
        {!loading && isSuccess && (
          <div className="w-full overflow-hidden rounded-3xl border border-[#EEEAF8] bg-white shadow-sm">
            <div className="px-6 py-10 text-center sm:px-10">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#E8F8EF]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-10 w-10 text-[#16A34A]"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12.5 9.5 17 19 7" />
                </svg>
              </div>

              <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#16A34A]">
                Payment successful
              </p>

              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Thank you!
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500">
                {message}
              </p>

              <div className="mt-8 rounded-2xl bg-[#F8F6FF] px-5 py-6">
                <p className="text-sm text-gray-500">Amount paid</p>

                <p className="mt-2 text-3xl font-extrabold text-[#7047D7]">
                  {transaction
                    ? formatAmount(transaction.amount, transaction.currency)
                    : "₦100.00"}
                </p>

                <p className="mt-2 text-xs text-gray-400">
                  One-time card verification payment
                </p>
              </div>

              {/* SUBSCRIPTION STATUS */}
              <div
                className={`mt-5 rounded-xl px-4 py-4 text-left ${
                  subscriptionActive ? "bg-[#E8F8EF]" : "bg-[#FFF7E6]"
                }`}
              >
                <p
                  className={`text-sm font-bold ${
                    subscriptionActive ? "text-[#15803D]" : "text-[#A16207]"
                  }`}
                >
                  {subscriptionActive
                    ? "Your Pro subscription is active"
                    : "Subscription activation requires attention"}
                </p>

                <p
                  className={`mt-1 text-sm leading-6 ${
                    subscriptionActive ? "text-[#166534]" : "text-[#854D0E]"
                  }`}
                >
                  {subscriptionActive
                    ? "Your organisation can now enjoy its Pro subscription benefits."
                    : "Your verification payment succeeded, but your recurring card authorisation could not be completed. Please contact support."}
                </p>
              </div>

              {/* TRANSACTION DETAILS */}
              {transaction && (
                <div className="mt-8 text-left">
                  <h2 className="mb-4 text-sm font-bold">
                    Transaction details
                  </h2>

                  <div className="space-y-4 rounded-2xl border border-[#EEEAF8] p-5">
                    <DetailRow
                      label="Payment reference"
                      value={transaction.reference}
                    />

                    <DetailRow
                      label="Payment date"
                      value={formatDate(transaction.payment_date)}
                    />

                    <DetailRow
                      label="Payment status"
                      value="Successful"
                      valueClass="text-[#16A34A]"
                    />

                    <DetailRow
                      label="Card"
                      value={
                        transaction.card?.last4
                          ? `${transaction.card.type || "Card"} ending in ${transaction.card.last4}`
                          : "Card verified"
                      }
                    />

                    {transaction.card?.bank && (
                      <DetailRow label="Bank" value={transaction.card.bank} />
                    )}
                  </div>
                </div>
              )}

              <Link
                href={dashboardUrl}
                className="mt-8 flex min-h-14 w-full items-center justify-center rounded-xl bg-[#7047D7] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#5D37C1]"
              >
                Return to Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* FAILED */}
        {!loading && isFailed && (
          <div className="w-full rounded-3xl border border-[#EEEAF8] bg-white px-6 py-10 text-center shadow-sm sm:px-10">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#FEECEC]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-10 w-10 text-[#DC2626]"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m18 6-12 12M6 6l12 12" />
              </svg>
            </div>

            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#DC2626]">
              Payment unsuccessful
            </p>

            <h1 className="text-2xl font-extrabold">
              We couldn&apos;t complete your payment
            </h1>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500">
              {message}
            </p>

            {reference && (
              <div className="mt-7 rounded-xl bg-[#F8F6FF] p-4 text-left">
                <p className="text-xs font-medium text-gray-500">
                  Payment reference
                </p>
                <p className="mt-1 break-all text-sm font-semibold">
                  {reference}
                </p>
              </div>
            )}

            <Link
              href={dashboardUrl}
              className="mt-8 flex min-h-14 w-full items-center justify-center rounded-xl bg-[#7047D7] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#5D37C1]"
            >
              Return to Dashboard
            </Link>
          </div>
        )}

        {/* PENDING */}
        {!loading && isPending && (
          <div className="w-full rounded-3xl border border-[#EEEAF8] bg-white px-6 py-10 text-center shadow-sm sm:px-10">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF7E6]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-10 w-10 text-[#D97706]"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </div>

            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#D97706]">
              Payment processing
            </p>

            <h1 className="text-2xl font-extrabold">
              We&apos;re confirming your payment
            </h1>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500">
              {message ||
                "Your payment has not yet been confirmed. Please give us a moment."}
            </p>

            {reference && (
              <div className="mt-7 rounded-xl bg-[#F8F6FF] p-4 text-left">
                <p className="text-xs font-medium text-gray-500">
                  Payment reference
                </p>
                <p className="mt-1 break-all text-sm font-semibold">
                  {reference}
                </p>
              </div>
            )}

            {attempts >= 10 && (
              <p className="mt-5 text-sm text-gray-500">
                Automatic checks have finished. Your payment has not been marked
                as failed. You can check again below.
              </p>
            )}

            <button
              type="button"
              onClick={() => verifyPayment(true)}
              disabled={checkingAgain}
              className="mt-8 flex min-h-14 w-full items-center justify-center rounded-xl bg-[#7047D7] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#5D37C1] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {checkingAgain ? "Checking payment..." : "Check payment again"}
            </button>

            <Link
              href={dashboardUrl}
              className="mt-4 inline-flex text-sm font-semibold text-[#7047D7] hover:underline"
            >
              Return to Dashboard
            </Link>
          </div>
        )}

        <p className="mt-8 text-center text-xs leading-5 text-gray-400">
          Your payment is securely processed by Paystack.
          <br />
          Tippified by Grundex Limited.
        </p>
      </div>
    </main>
  );
}

function DetailRow({
  label,
  value,
  valueClass = "",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-xs text-gray-500 sm:text-sm">{label}</span>

      <span
        className={`break-all text-right text-xs font-semibold sm:text-sm ${valueClass}`}
      >
        {value}
      </span>
    </div>
  );
}
export default function PaymentConfirmationPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#FAF9FF]">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#E9E1FF] border-t-[#7047D7]" />
        </main>
      }
    >
      <PaymentConfirmationContent />
    </Suspense>
  );
}
