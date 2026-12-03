"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiHeart,
  FiRefreshCw,
  FiShield,
  FiXCircle,
  FiZap,
} from "react-icons/fi";

const API_BASE_URL = "https://api.tippified.com";

type VerificationStatus = "loading" | "success" | "pending" | "failed";

interface PaymentDetails {
  reference?: string;
  status?: string;
  amount?: string | number;
  currency?: string;
}

interface ContributionDetails {
  reference?: string;
  donor_name?: string | null;
  message?: string;
  is_anonymous?: boolean;
}

interface CampaignDetails {
  title?: string;
  slug?: string;
}

interface VerificationResponse {
  success?: boolean;
  status?: string;
  detail?: string;
  message?: string;
  payment?: PaymentDetails;
  contribution?: ContributionDetails;
  campaign?: CampaignDetails;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function formatCurrency(amount: string | number, currency: string): string {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return `${currency} 0`;
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-NG")}`;
  }
}

function getVerificationStatus(data: VerificationResponse): VerificationStatus {
  const paymentStatus = data.status?.toLowerCase();

  if (
    data.success === true ||
    paymentStatus === "successful" ||
    paymentStatus === "success"
  ) {
    return "success";
  }

  if (
    paymentStatus === "pending" ||
    paymentStatus === "processing" ||
    paymentStatus === "ongoing"
  ) {
    return "pending";
  }

  return "failed";
}

export default function CampaignContributionVerificationPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [status, setStatus] = useState<VerificationStatus>("loading");

  const [reference, setReference] = useState("");
  const [verification, setVerification] = useState<VerificationResponse | null>(
    null,
  );

  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  const requestStarted = useRef(false);

  const campaignSlug = verification?.campaign?.slug || slug;

  const campaignHref = `/campaign/${encodeURIComponent(campaignSlug)}`;

  const verifyPayment = useCallback(
    async (paymentReference: string, signal: AbortSignal) => {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/public/campaigns/${encodeURIComponent(
          slug,
        )}/contribute/verify/${encodeURIComponent(paymentReference)}/`,
        {
          method: "GET",
          signal,
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      let data: VerificationResponse;

      try {
        const rawData: unknown = await response.json();

        if (!isRecord(rawData)) {
          throw new Error("Invalid verification response.");
        }

        data = rawData as VerificationResponse;
      } catch {
        throw new Error(
          "We couldn't read the payment verification response. Please try again.",
        );
      }

      setVerification(data);

      const resultStatus = getVerificationStatus(data);

      if (resultStatus === "success") {
        setStatus("success");
        setErrorMessage("");
        return;
      }

      if (resultStatus === "pending") {
        setStatus("pending");
        setErrorMessage(
          data.detail ||
            "Your payment is still being confirmed. Please check again shortly.",
        );
        return;
      }

      setStatus("failed");
      setErrorMessage(
        data.detail ||
          data.message ||
          (response.ok
            ? "We couldn't confirm this payment."
            : "Payment verification was unsuccessful."),
      );
    },
    [slug],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function startVerification() {
      if (requestStarted.current) {
        return;
      }

      requestStarted.current = true;

      const query = new URLSearchParams(window.location.search);
      const paymentReference = query.get("reference")?.trim() || "";

      setReference(paymentReference);

      if (!paymentReference) {
        setStatus("failed");
        setErrorMessage(
          "We couldn't find a Paystack payment reference in this page's address.",
        );
        return;
      }

      setStatus("loading");
      setErrorMessage("");

      try {
        await verifyPayment(paymentReference, controller.signal);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setStatus("failed");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong while verifying your payment.",
        );
      }
    }

    if (slug) {
      startVerification();
    }

    return () => {
      controller.abort();
    };
  }, [slug, attempt, verifyPayment]);

  const handleRetry = () => {
    requestStarted.current = false;
    setVerification(null);
    setErrorMessage("");
    setStatus("loading");
    setAttempt((previous) => previous + 1);
  };

  const payment = verification?.payment;
  const contribution = verification?.contribution;
  const campaign = verification?.campaign;

  const amount =
    payment?.amount !== undefined && payment?.amount !== null
      ? formatCurrency(payment.amount, payment.currency || "NGN")
      : null;

  const supporterName = contribution?.is_anonymous
    ? "Anonymous supporter"
    : contribution?.donor_name || "Supporter";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F8F7FC] px-5 py-12 text-[#190D2E]">
      <div className="pointer-events-none absolute top-0 right-0 left-0 mx-auto h-80 max-w-3xl rounded-full bg-purple-200/40 blur-3xl" />

      <div className="relative w-full max-w-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-700 text-white shadow-lg shadow-purple-700/20">
            <FiZap size={25} />
          </div>

          <p className="mt-4 text-xs font-extrabold tracking-[0.2em] text-purple-600 uppercase">
            Tippified Crowdfunding
          </p>

          <h1 className="mt-2 font-['Bricolage_Grotesque'] text-3xl font-extrabold sm:text-4xl">
            Payment confirmation
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            We are checking the status of your contribution.
          </p>
        </div>

        <section className="overflow-hidden rounded-[28px] border border-purple-100 bg-white shadow-[0_25px_80px_-35px_rgba(76,29,149,0.25)]">
          {status === "loading" && (
            <div className="px-7 py-14 text-center sm:px-10">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-purple-50">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-100 border-t-purple-700" />
              </div>

              <h2 className="mt-7 font-['Bricolage_Grotesque'] text-2xl font-extrabold">
                Verifying your payment
              </h2>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-gray-500">
                Please wait while we confirm your contribution with Paystack. Do
                not close this page.
              </p>

              <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-purple-50 px-4 py-2 text-xs font-bold text-purple-700">
                <FiShield size={14} />
                Secure payment verification
              </div>
            </div>
          )}

          {status === "success" && (
            <>
              <div className="bg-linear-to-br from-purple-700 to-[#8B5CF6] px-7 py-10 text-center text-white sm:px-10">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-white/15">
                  <FiCheckCircle size={42} />
                </div>

                <p className="mt-6 text-xs font-extrabold tracking-[0.2em] text-purple-100 uppercase">
                  Payment successful
                </p>

                <h2 className="mt-3 font-['Bricolage_Grotesque'] text-3xl font-extrabold sm:text-4xl">
                  Thank you for your support!
                </h2>

                <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-purple-100">
                  Your contribution has been received successfully. Your
                  generosity is making a difference.
                </p>
              </div>

              <div className="p-7 sm:p-9">
                <div className="rounded-2xl bg-[#F8F7FC] p-5">
                  <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                    Contribution details
                  </p>

                  <div className="mt-5 space-y-4">
                    {campaign?.title && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="text-sm text-gray-500">Campaign</span>
                        <span className="max-w-[65%] text-right text-sm font-bold">
                          {campaign.title}
                        </span>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-4">
                      <span className="text-sm text-gray-500">Supporter</span>
                      <span className="text-right text-sm font-bold">
                        {supporterName}
                      </span>
                    </div>

                    {amount && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="text-sm text-gray-500">Amount</span>
                        <span className="text-right text-base font-extrabold text-purple-700">
                          {amount}
                        </span>
                      </div>
                    )}

                    <div className="border-t border-purple-100 pt-4">
                      <p className="text-xs font-semibold text-gray-400">
                        Payment reference
                      </p>
                      <p className="mt-1 break-all text-sm font-bold text-[#190D2E]">
                        {payment?.reference || reference}
                      </p>
                    </div>
                  </div>
                </div>

                {contribution?.message && !contribution.is_anonymous && (
                  <div className="mt-5 rounded-2xl border border-purple-100 bg-purple-50/60 p-5">
                    <p className="text-xs font-bold tracking-widest text-purple-600 uppercase">
                      Your message
                    </p>
                    <p className="mt-2 text-sm leading-7 text-gray-600">
                      {contribution.message}
                    </p>
                  </div>
                )}

                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                  <FiHeart
                    size={19}
                    className="mt-0.5 shrink-0 text-emerald-600"
                  />
                  <p className="text-sm leading-6 text-emerald-800">
                    Thank you for believing in this campaign. Your support
                    brings it one step closer to its goal.
                  </p>
                </div>

                <Link
                  href={campaignHref}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-700 px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-purple-700/20 transition hover:bg-purple-800"
                >
                  Return to campaign
                  <FiArrowLeft className="rotate-180" size={18} />
                </Link>
              </div>
            </>
          )}

          {status === "pending" && (
            <div className="px-7 py-12 text-center sm:px-10">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <FiClock size={40} />
              </div>

              <p className="mt-6 text-xs font-extrabold tracking-[0.2em] text-amber-600 uppercase">
                Awaiting confirmation
              </p>

              <h2 className="mt-3 font-['Bricolage_Grotesque'] text-2xl font-extrabold">
                Your payment is being processed
              </h2>

              <p className="mt-3 text-sm leading-7 text-gray-500">
                {errorMessage}
              </p>

              <p className="mt-4 break-all text-xs text-gray-400">
                Reference: {reference}
              </p>

              <button
                type="button"
                onClick={handleRetry}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-700 px-6 py-4 text-base font-bold text-white hover:bg-purple-800"
              >
                <FiRefreshCw size={17} />
                Check payment again
              </button>

              <Link
                href={campaignHref}
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-purple-700 hover:text-purple-900"
              >
                <FiArrowLeft size={16} />
                Return to campaign
              </Link>
            </div>
          )}

          {status === "failed" && (
            <div className="px-7 py-12 text-center sm:px-10">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-red-600">
                <FiXCircle size={40} />
              </div>

              <p className="mt-6 text-xs font-extrabold tracking-[0.2em] text-red-600 uppercase">
                Verification unsuccessful
              </p>

              <h2 className="mt-3 font-['Bricolage_Grotesque'] text-2xl font-extrabold">
                We could not confirm your payment
              </h2>

              <p className="mt-3 text-sm leading-7 text-gray-500">
                {errorMessage ||
                  "Your payment could not be confirmed. Please check the payment status before trying again."}
              </p>

              {reference && (
                <div className="mt-5 rounded-xl bg-gray-50 p-4 text-left">
                  <p className="text-xs font-semibold text-gray-400">
                    Payment reference
                  </p>
                  <p className="mt-1 break-all text-sm font-bold text-gray-700">
                    {reference}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleRetry}
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-700 px-6 py-4 text-base font-bold text-white hover:bg-purple-800"
              >
                <FiRefreshCw size={17} />
                Try verification again
              </button>

              <Link
                href={campaignHref}
                className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-purple-700 hover:text-purple-900"
              >
                <FiArrowLeft size={16} />
                Return to campaign
              </Link>
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-xs leading-6 text-gray-400">
          Payments are securely processed through Paystack.
          <br />
          Keep your payment reference for future enquiries.
        </p>
      </div>
    </main>
  );
}
