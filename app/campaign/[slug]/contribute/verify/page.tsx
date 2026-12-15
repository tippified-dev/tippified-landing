"use client";

import { toJpeg } from "html-to-image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiDownload,
  FiRefreshCw,
  FiShare2,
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
  payment_date?: string | null;
  created_at?: string;
}

interface ContributionDetails {
  reference?: string;
  donor_name?: string | null;
  message?: string;
  is_anonymous?: boolean;
}

interface CampaignDetails {
  name?: string;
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

  const [certificateDownloading, setCertificateDownloading] = useState(false);
  const [certificateError, setCertificateError] = useState("");
  const [shareLoading, setShareLoading] = useState(false);
  const [shareMessage, setShareMessage] = useState("");

  const requestStarted = useRef(false);
  const certificateRef = useRef<HTMLDivElement>(null);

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

  // The private certificate always displays the actual donor name.
  const supporterName = contribution?.donor_name || "Supporter";

  const paymentDate = (() => {
    if (!payment?.payment_date) return null;

    const parsedDate = new Date(payment.payment_date);

    if (Number.isNaN(parsedDate.getTime())) return null;

    return new Intl.DateTimeFormat("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(parsedDate);
  })();

  const certificateReference =
    contribution?.reference || payment?.reference || reference;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${campaignHref}`
      : campaignHref;

  const shareText = `I just supported this campaign on Tippified Crowdfunding.

Campaign: ${campaign?.name || "Campaign"}

You can also support this cause using this link.`;

  const completeShareText = `${shareText}

${shareUrl}`;

  const encodedShareUrl = encodeURIComponent(shareUrl);
  const encodedShareText = encodeURIComponent(shareText);
  const encodedCompleteShareText = encodeURIComponent(completeShareText);

  const generateCertificateImage = async (): Promise<string> => {
    const certificate = certificateRef.current;

    if (!certificate) {
      throw new Error("Certificate is not ready.");
    }

    const originalStyle = {
      position: certificate.style.position,
      left: certificate.style.left,
      top: certificate.style.top,
      zIndex: certificate.style.zIndex,
    };

    try {
      await document.fonts.ready;

      // Temporarily bring the certificate into the viewport.
      certificate.style.position = "fixed";
      certificate.style.left = "0";
      certificate.style.top = "0";
      certificate.style.zIndex = "999999";

      // Allow the browser to render the certificate.
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      return await toJpeg(certificate, {
        quality: 0.98,
        pixelRatio: 2,
        width: 1200,
        height: 1600,
        backgroundColor: "#FBF9F5",
        cacheBust: true,
      });
    } finally {
      // Restore the hidden certificate position.
      certificate.style.position = originalStyle.position;
      certificate.style.left = originalStyle.left;
      certificate.style.top = originalStyle.top;
      certificate.style.zIndex = originalStyle.zIndex;
    }
  };

  const handleCertificateDownload = async () => {
    if (!certificateRef.current) return;

    try {
      setCertificateDownloading(true);
      setCertificateError("");

      const imageUrl = await generateCertificateImage();

      const safeName = (campaign?.name || "campaign")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const fileName = `tippified-contribution-${safeName}.jpg`;

      // Mobile: use the native sharing sheet to save or share the JPG.
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile && navigator.share) {
        const response = await fetch(imageUrl);
        const blob = await response.blob();

        const file = new File([blob], fileName, {
          type: "image/jpeg",
        });

        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Tippified Contribution Certificate",
          });
          return;
        }
      }

      // Desktop and browsers without file sharing support.
      const link = document.createElement("a");
      link.download = fileName;
      link.href = imageUrl;

      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      setCertificateError(
        "We couldn't generate your certificate. Please try again.",
      );
    } finally {
      setCertificateDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    if (!certificateRef.current) return;

    try {
      setShareLoading(true);
      setShareMessage("");

      const imageUrl = await generateCertificateImage();

      const response = await fetch(imageUrl);
      const blob = await response.blob();

      const file = new File([blob], "tippified-contribution-certificate.jpg", {
        type: "image/jpeg",
      });

      const shareData: ShareData = {
        title: "My Tippified Contribution",
        text: shareText,
        url: shareUrl,
        files: [file],
      };

      if (
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share(shareData);
        setShareMessage("Your certificate was shared successfully.");
        return;
      }

      // Fallback for browsers without image-sharing support.
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = "tippified-contribution-certificate.jpg";

      document.body.appendChild(link);
      link.click();
      link.remove();

      try {
        await navigator.clipboard.writeText(completeShareText);
        setShareMessage(
          "Your certificate has been downloaded and the sharing message copied. Upload the image to your preferred social platform.",
        );
      } catch {
        setShareMessage(
          "Your certificate has been downloaded. You can upload it to your preferred social platform.",
        );
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      setShareMessage(
        "We couldn't open the sharing options. Please download your certificate and share it manually.",
      );
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyShareText = async () => {
    try {
      await navigator.clipboard.writeText(completeShareText);
      setShareMessage("Your campaign sharing message has been copied.");
    } catch {
      setShareMessage(
        "Unable to copy automatically. Please use one of the social sharing links.",
      );
    }
  };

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
                    {campaign?.name && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="text-sm text-gray-500">Campaign</span>
                        <span className="max-w-[65%] text-right text-sm font-bold">
                          {campaign.name}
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

                    {paymentDate && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="text-sm text-gray-500">
                          Payment date
                        </span>
                        <span className="text-right text-sm font-bold">
                          {paymentDate}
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

                {/* Certificate download */}
                <div className="mt-7 rounded-2xl border border-purple-100 p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                      <FiDownload size={21} />
                    </div>

                    <div>
                      <h3 className="font-bold text-[#190D2E]">
                        Your Certificate of Contribution
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-gray-500">
                        Download your personalised certificate as a
                        high-resolution JPG and keep it or share it with others.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCertificateDownload}
                    disabled={certificateDownloading}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 py-4 text-sm font-extrabold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <FiDownload size={17} />
                    {certificateDownloading
                      ? "Preparing certificate..."
                      : "Download certificate"}
                  </button>

                  {certificateError && (
                    <p className="mt-3 text-sm text-red-600">
                      {certificateError}
                    </p>
                  )}
                </div>

                {/* Social sharing */}
                <div className="mt-6 rounded-2xl border border-purple-100 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                      <FiShare2 size={21} />
                    </div>

                    <div>
                      <h3 className="font-bold text-[#190D2E]">
                        Share your support
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-gray-500">
                        Let others discover this campaign and support the cause.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <a
                      href={`https://wa.me/?text=${encodedCompleteShareText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-xl border border-green-100 bg-green-50 px-3 py-3 text-sm font-bold text-green-800 transition hover:bg-green-100"
                    >
                      WhatsApp
                    </a>

                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}&quote=${encodedShareText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-xl border border-blue-100 bg-blue-50 px-3 py-3 text-sm font-bold text-blue-800 transition hover:bg-blue-100"
                    >
                      Facebook
                    </a>

                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodedShareText}&url=${encodedShareUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-bold text-gray-900 transition hover:bg-gray-100"
                    >
                      X (Twitter)
                    </a>

                    <a
                      href={`https://t.me/share/url?url=${encodedShareUrl}&text=${encodedShareText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-xl border border-sky-100 bg-sky-50 px-3 py-3 text-sm font-bold text-sky-800 transition hover:bg-sky-100"
                    >
                      Telegram
                    </a>
                  </div>

                  <div className="mt-4 border-t border-purple-100 pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Share certificate using your phone
                    </p>

                    <button
                      type="button"
                      onClick={handleNativeShare}
                      disabled={shareLoading}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#190D2E] px-5 py-4 text-sm font-bold text-white transition hover:bg-purple-950 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <FiShare2 size={17} />
                      {shareLoading
                        ? "Preparing sharing options..."
                        : "Instagram · TikTok · Snapchat · More"}
                    </button>

                    <p className="mt-3 text-xs leading-5 text-gray-500">
                      Your phone sharing options will open where supported.
                      Choose Instagram, TikTok, Snapchat or another available
                      app.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyShareText}
                    className="mt-3 w-full rounded-xl border border-purple-100 px-4 py-3 text-sm font-bold text-purple-700 transition hover:bg-purple-50"
                  >
                    Copy campaign sharing message
                  </button>

                  {shareMessage && (
                    <p
                      aria-live="polite"
                      className="mt-3 text-sm leading-6 text-purple-700"
                    >
                      {shareMessage}
                    </p>
                  )}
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

        {/* Off-screen certificate used to generate the downloadable JPG. */}
        {status === "success" && (
          <div
            ref={certificateRef}
            style={{
              position: "fixed",
              left: "-15000px",
              top: "0",
              width: "1200px",
              height: "1600px",
              padding: "55px",
              opacity: 1,
              pointerEvents: "none",
              zIndex: 1,
              backgroundColor: "#FBF9F5",
              color: "#24133D",
              fontFamily: "Georgia, serif",
              overflow: "hidden",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                border: "3px solid #B58A43",
                padding: "14px",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  border: "2px solid #51228A",
                  padding: "75px 65px",
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    fontFamily: "Arial, sans-serif",
                    fontSize: "30px",
                    fontWeight: 800,
                    letterSpacing: "5px",
                    color: "#51228A",
                  }}
                >
                  TIPPI FIED
                </div>

                <div
                  style={{
                    marginTop: "12px",
                    fontFamily: "Arial, sans-serif",
                    fontSize: "17px",
                    fontWeight: 600,
                    letterSpacing: "5px",
                    color: "#A17A3E",
                  }}
                >
                  CROWDFUNDING
                </div>

                <div
                  style={{
                    width: "120px",
                    height: "3px",
                    background: "#B58A43",
                    marginTop: "55px",
                  }}
                />

                <p
                  style={{
                    marginTop: "55px",
                    fontSize: "24px",
                    letterSpacing: "7px",
                    color: "#9B7B49",
                    textTransform: "uppercase",
                  }}
                >
                  Certificate of
                </p>

                <h1
                  style={{
                    marginTop: "12px",
                    fontSize: "68px",
                    lineHeight: 1.15,
                    fontWeight: 700,
                    color: "#321451",
                  }}
                >
                  Contribution
                </h1>

                <p
                  style={{
                    marginTop: "65px",
                    fontFamily: "Arial, sans-serif",
                    fontSize: "24px",
                    color: "#71677C",
                  }}
                >
                  I just supported this campaign on Tippified Crowdfunding
                </p>

                <h2
                  style={{
                    marginTop: "30px",
                    fontSize: "57px",
                    lineHeight: 1.2,
                    fontWeight: 700,
                    color: "#51228A",
                    maxWidth: "900px",
                    overflowWrap: "anywhere",
                  }}
                >
                  {supporterName}
                </h2>

                <div
                  style={{
                    width: "180px",
                    height: "2px",
                    background: "#B58A43",
                    marginTop: "30px",
                  }}
                />

                <p
                  style={{
                    marginTop: "45px",
                    fontFamily: "Arial, sans-serif",
                    fontSize: "23px",
                    color: "#71677C",
                  }}
                >
                  For supporting the campaign
                </p>

                <h3
                  style={{
                    marginTop: "20px",
                    fontSize: "38px",
                    lineHeight: 1.35,
                    color: "#321451",
                    maxWidth: "900px",
                    overflowWrap: "anywhere",
                  }}
                >
                  {campaign?.name || "Campaign"}
                </h3>

                {amount && (
                  <>
                    <p
                      style={{
                        marginTop: "55px",
                        fontFamily: "Arial, sans-serif",
                        fontSize: "19px",
                        letterSpacing: "3px",
                        color: "#9B7B49",
                      }}
                    >
                      CONTRIBUTION AMOUNT
                    </p>

                    <p
                      style={{
                        marginTop: "15px",
                        fontSize: "52px",
                        fontWeight: 700,
                        color: "#51228A",
                      }}
                    >
                      {amount}
                    </p>
                  </>
                )}

                <div
                  style={{
                    marginTop: "65px",
                    width: "100%",
                    padding: "28px",
                    background: "#F2ECF8",
                    border: "1px solid #E0D2EE",
                    boxSizing: "border-box",
                    fontFamily: "Arial, sans-serif",
                  }}
                >
                  {paymentDate && (
                    <p style={{ fontSize: "19px", color: "#655575" }}>
                      Contribution date: {paymentDate}
                    </p>
                  )}

                  <p
                    style={{
                      marginTop: paymentDate ? "18px" : 0,
                      fontSize: "17px",
                      color: "#655575",
                    }}
                  >
                    Contribution reference
                  </p>

                  <p
                    style={{
                      marginTop: "10px",
                      fontSize: "19px",
                      fontWeight: 700,
                      color: "#321451",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {certificateReference}
                  </p>
                </div>

                <div
                  style={{
                    marginTop: "auto",
                    paddingTop: "45px",
                    fontFamily: "Arial, sans-serif",
                  }}
                >
                  <div
                    style={{
                      width: "100px",
                      height: "100px",
                      borderRadius: "50%",
                      border: "3px solid #B58A43",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 25px",
                      color: "#51228A",
                      fontFamily: "Georgia, serif",
                      fontSize: "43px",
                      fontWeight: 700,
                    }}
                  >
                    T
                  </div>

                  <p
                    style={{
                      fontSize: "19px",
                      fontWeight: 800,
                      letterSpacing: "4px",
                      color: "#51228A",
                    }}
                  >
                    DISCOVER. CELEBRATE. SUPPORT.
                  </p>

                  <p
                    style={{
                      marginTop: "15px",
                      fontSize: "17px",
                      color: "#8A7F92",
                    }}
                  >
                    Tippified Crowdfunding
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs leading-6 text-gray-400">
          Payments are securely processed through Paystack.
          <br />
          Keep your payment reference for future enquiries.
        </p>
      </div>
    </main>
  );
}
