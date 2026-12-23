"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  FiActivity,
  FiArrowRight,
  FiCheckCircle,
  FiChevronDown,
  FiChevronRight,
  FiCreditCard,
  FiDollarSign,
  FiEye,
  FiHeart,
  FiHelpCircle,
  FiHome,
  FiLogOut,
  FiMenu,
  FiPlus,
  FiRefreshCw,
  FiSettings,
  FiShield,
  FiTarget,
  FiTrendingUp,
  FiUser,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { CROWDFUNDING_ROUTES } from "../config/crowdfunding";
import { bricolage, fredoka } from "../font";

const API_BASE_URL = "https://api.tippified.com";

interface CrowdfundingAccount {
  id?: number;
  email: string;
  account_type: "individual" | "organisation";
  first_name?: string;
  last_name?: string;
  organisation_name?: string;
  representative_name?: string;
  representative_position?: string;
  city?: string;
  country?: string;
  phone_number?: string;
  is_email_verified?: boolean;
  created_at?: string;

  slug?: string;
  logo_url?: string | null;
  cover_image_url?: string | null;
  about?: string;
  cac_number?: string;
  instagram_url?: string;
  twitter_url?: string;
  facebook_url?: string;
  tiktok_url?: string;
  youtube_url?: string;
}

interface PaystackBank {
  name: string;
  code: string | number;
}
interface SavedOrganizationBankAccount {
  bank_name: string;
  account_name: string;
  account_number: string;
  verification_status: "pending" | "verified" | "failed";
  verified_at: string | null;
}

interface OrganizationBankAccountResponse {
  message?: string;
  error?: string;
  banks?: PaystackBank[];
  bank_account?: SavedOrganizationBankAccount | null;
}

interface RecentContribution {
  id: number;
  campaign_name: string;
  contributor_name: string;
  is_anonymous: boolean;
  amount: string;
  currency: "NGN" | "USD" | "GHS" | "KES";
  contributed_at: string;
}

interface RecentContributionsResponse {
  success: boolean;
  count: number;
  results: RecentContribution[];
}

interface CrowdfundingSubscription {
  plan: string;
  is_pro: boolean;
  status: string;
  price: string | null;
  currency: string;
  billing_interval: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;

  next_billing_date?: string | null;
  last_payment_date?: string | null;
  failed_payment_count?: number;
  outstanding_amount?: string | number;
  outstanding_invoice_count?: number;

  card?: {
    has_saved_card: boolean;
    last4: string | null;
    type: string | null;
    bank: string | null;
    exp_month: string | number | null;
    exp_year: string | number | null;
  } | null;

  failed_payment_attempts?: Array<{
    id: number;
    reference: string;
    amount: string | number;
    currency: string;
    status: string;
    failure_reason: string | null;
    attempted_at: string;
    completed_at: string | null;
  }>;
}

interface CrowdfundingSubscriptionInvoice {
  id: number;
  subscription_id: number;
  plan: string;
  period_start: string;
  period_end: string;
  due_date: string;
  amount: string | number;
  currency: string;
  status: string;
  paid_at: string | null;
  can_pay_now: boolean;
  has_pending_attempt: boolean;
  payment_attempts: Array<{
    id: number;
    reference: string;
    amount: string | number;
    currency: string;
    status: string;
    failure_reason: string | null;
    attempted_at: string;
    completed_at: string | null;
  }>;
  created_at: string;
}
interface CrowdfundingSubscriptionPayment {
  id: number;
  reference: string;
  amount: string | number;
  currency: string;
  status: string;
  failure_reason: string | null;
  attempted_at: string;
  completed_at: string | null;
  invoice: {
    id: number;
    period_start: string | null;
    period_end: string | null;
    status: string | null;
    paid_at: string | null;
  } | null;
  plan: string;
}

interface OrganisationContributionCampaign {
  id: number;
  name: string;
  total_raised: string;
  currency: string;
  status: string;
}

interface OrganisationContributionsResponse {
  success: boolean;
  campaign_count: number;
  campaigns: OrganisationContributionCampaign[];
  currency_totals: Record<string, string>;
}

interface CrowdfundingEntitlements {
  max_active_campaigns: number;
  max_bank_accounts_per_campaign: number;
  max_gallery_images: number;
  max_video_duration_seconds: number;
}

interface CrowdfundingSubscriptionResponse {
  success: boolean;
  subscription: CrowdfundingSubscription;
  limits: CrowdfundingEntitlements;
  features: Record<string, boolean>;
}

interface DashboardCampaign {
  id: number;
  status: string;
  view_count: number;
  contributor_count: number;
  total_raised: string | number;
}

interface MyCampaignsResponse {
  success: boolean;
  count: number;
  results: DashboardCampaign[];
}

interface CampaignDashboardStats {
  activeCampaigns: number;
  totalContributors: number;
  campaignViews: number;
  totalFundsRaised: number;
}

interface NavItem {
  label: string;
  icon: React.ElementType;
  active?: boolean;
  badge?: string;
}

const mainNavigation: NavItem[] = [
  {
    label: "Overview",
    icon: FiHome,
    active: true,
  },
  {
    label: "My campaigns",
    icon: FiTarget,
  },
  {
    label: "Contributions",
    icon: FiDollarSign,
  },
  {
    label: "Campaign updates",
    icon: FiActivity,
  },
];

const accountNavigation: NavItem[] = [
  {
    label: "Verification",
    icon: FiShield,
  },
  {
    label: "Account settings",
    icon: FiSettings,
  },
];

function getAccountName(account: CrowdfundingAccount) {
  if (account.account_type === "organisation") {
    return account.organisation_name || "Your organisation";
  }

  return (
    `${account.first_name || ""} ${account.last_name || ""}`.trim() ||
    "Your account"
  );
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function formatContributionDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }

  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("en", {
    numeric: "auto",
  });

  if (Math.abs(seconds) < 60) {
    return formatter.format(seconds, "second");
  }

  const minutes = Math.round(seconds / 60);

  if (Math.abs(minutes) < 60) {
    return formatter.format(minutes, "minute");
  }

  const hours = Math.round(minutes / 60);

  if (Math.abs(hours) < 24) {
    return formatter.format(hours, "hour");
  }

  const days = Math.round(hours / 24);

  return formatter.format(days, "day");
}

function formatContributionAmount(
  amount: string,
  currency: RecentContribution["currency"],
): string {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return `${currency} ${amount}`;
  }

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numericAmount);
}

function formatDate(date?: string) {
  if (!date) return "New member";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "New member";

  return new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
  }).format(parsed);
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
  iconStyle: string;
}) {
  return (
    <div className="group rounded-3x1 border border-zinc-100 bg-white p-6 md:p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_-25px_rgba(91,33,182,0.22)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-zinc-500">{title}</p>

          <h3
            className={`${fredoka.className} mt-3 text-[32px] font-bold leading-none tracking-tight text-[#190D2E]`}
          >
            {value}
          </h3>
        </div>

        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2x1 ${iconStyle}`}
        >
          <Icon size={22} />
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2">
        <span className="text-sm leading-6 text-zinc-400">{description}</span>
      </div>
    </div>
  );
}

function SidebarItem({
  item,
  onClick,
}: {
  item: NavItem;
  onClick?: () => void;
}) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center justify-between rounded-xl px-4 py-3.5 text-left transition-all ${
        item.active
          ? "bg-[#6D28D9] text-white shadow-[0_8px_20px_-8px_rgba(109,40,217,0.65)]"
          : "text-zinc-500 hover:bg-purple-50 hover:text-[#6D28D9]"
      }`}
    >
      <span className="flex items-center gap-3">
        <Icon size={20} />

        <span className="text-[15px] font-semibold">{item.label}</span>
      </span>

      {item.badge && (
        <span className="rounded-md bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-[#6D28D9]">
          {item.badge}
        </span>
      )}
    </button>
  );
}

function SubscriptionCard({
  data,
  loading,
  error,
}: {
  data: CrowdfundingSubscriptionResponse | null;
  loading: boolean;
  error: string;
}) {
  if (loading) {
    return (
      <section className="mb-8 rounded-3xl border border-purple-100 bg-white p-6 md:p-8">
        <div className="h-5 w-40 animate-pulse rounded bg-purple-100" />
        <div className="mt-4 h-8 w-52 animate-pulse rounded bg-zinc-100" />
        <div className="mt-3 h-4 w-72 animate-pulse rounded bg-zinc-100" />
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="mb-8 rounded-3xl border border-red-100 bg-white p-6 md:p-8">
        <h3
          className={`${fredoka.className} text-base font-bold text-[#190D2E]`}
        >
          Subscription information unavailable
        </h3>

        <p className="mt-2 text-sm leading-6 text-zinc-500">
          {error || "We couldn't retrieve your subscription information."}
        </p>
      </section>
    );
  }

  const { subscription, limits } = data;
  const isPro = subscription.is_pro;

  const formattedPrice =
    subscription.price !== null
      ? new Intl.NumberFormat("en-NG", {
          style: "currency",
          currency: subscription.currency || "NGN",
          maximumFractionDigits: 0,
        }).format(Number(subscription.price))
      : null;

  return (
    <section className="relative mb-8 overflow-hidden rounded-3xl border border-purple-100 bg-white p-6 md:p-8">
      <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-purple-100/50 blur-3xl" />

      <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-purple-50 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
              Your subscription
            </span>

            <span
              className={`rounded-full px-3.5 py-2 text-xs font-bold capitalize ${
                isPro
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {isPro ? "Active Pro" : "Free plan"}
            </span>
          </div>

          <h3
            className={`${fredoka.className} mt-5 text-[28px] font-bold leading-tight text-[#190D2E]`}
          >
            {isPro ? "Tippified Pro" : "Tippified Free"}
          </h3>

          <p className="mt-2.5 max-w-lg text-[15px] leading-7 text-zinc-500">
            {isPro
              ? "Your organisation has access to Pro crowdfunding features."
              : "You're currently using the free crowdfunding plan. Upgrade to Pro to unlock more fundraising capabilities."}
          </p>

          {formattedPrice && (
            <p className="mt-4 text-base font-bold text-[#6D28D9]">
              {formattedPrice}
              <span className="font-medium text-zinc-400">
                {" "}
                / {subscription.billing_interval || "month"}
              </span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 md:min-w-72">
          <div className="rounded-2xl bg-[#F8F5FF] p-5">
            <p className="text-[13px] leading-5 text-zinc-500">
              Active campaigns
            </p>

            <p
              className={`${fredoka.className} mt-2 text-[28px] font-bold leading-none text-[#190D2E]`}
            >
              {limits.max_active_campaigns}
            </p>

            <p className="mt-2 text-xs text-zinc-400">Maximum allowed</p>
          </div>

          <div className="rounded-2xl bg-[#F8F5FF] p-5">
            <p className="text-[13px] leading-5 text-zinc-500">
              Bank accounts per campaign
            </p>

            <p
              className={`${fredoka.className} mt-2 text-[28px] font-bold leading-none text-[#190D2E]`}
            >
              {limits.max_bank_accounts_per_campaign}
            </p>

            <p className="mt-2 text-xs text-zinc-400">Maximum allowed</p>
          </div>
        </div>
      </div>

      {isPro && subscription.current_period_end && (
        <div className="relative mt-7 border-t border-zinc-100 pt-5">
          <p className="text-sm leading-6 text-zinc-500">
            {subscription.cancel_at_period_end
              ? "Your subscription is scheduled to end on"
              : "Your current subscription period ends on"}{" "}
            <span className="font-bold text-[#190D2E]">
              {new Intl.DateTimeFormat("en-NG", {
                day: "numeric",
                month: "long",
                year: "numeric",
              }).format(new Date(subscription.current_period_end))}
            </span>
          </p>
        </div>
      )}
    </section>
  );
}

interface BillingSectionProps {
  subscription: CrowdfundingSubscription | null;
  invoices: CrowdfundingSubscriptionInvoice[];
  invoicesLoading: boolean;
  invoicesError: string | null;
  paymentHistory: CrowdfundingSubscriptionPayment[];
  historyLoading: boolean;
  historyError: string | null;
  payingInvoiceId: number | null;
  paymentMessage: {
    type: "success" | "error";
    text: string;
  } | null;
  onPayInvoice: (invoiceId: number) => void;
  onRefreshInvoices: () => void;
  onRefreshHistory: () => void;
}

function BillingSection({
  subscription,
  invoices,
  invoicesLoading,
  invoicesError,
  paymentHistory,
  historyLoading,
  historyError,
  payingInvoiceId,
  paymentMessage,
  onPayInvoice,
  onRefreshInvoices,
  onRefreshHistory,
}: BillingSectionProps) {
  const formatMoney = (
    amount: string | number | null | undefined,
    currency = "NGN",
  ) => {
    const value = Number(amount);

    if (!Number.isFinite(value)) return "—";

    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (date: string | null | undefined) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const statusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
      case "paid":
      case "success":
        return "bg-green-50 text-green-700";

      case "past_due":
      case "overdue":
      case "failed":
        return "bg-red-50 text-red-700";

      case "pending":
        return "bg-amber-50 text-amber-700";

      case "cancelled":
      case "canceled":
      case "void":
        return "bg-gray-100 text-gray-600";

      default:
        return "bg-purple-50 text-purple-700";
    }
  };

  const displayStatus = (status: string) =>
    status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

  const latestFailure = (invoice: CrowdfundingSubscriptionInvoice) =>
    [...invoice.payment_attempts]
      .reverse()
      .find((attempt) => attempt.status === "failed");

  const card = subscription?.card;

  return (
    <div className="space-y-4 pb-6">
      {/* Subscription overview */}
      <div className="rounded-2xl bg-linear-to-br from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] p-5 text-white shadow-lg sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-purple-100">
              Current subscription
            </p>

            <h2 className="mt-2 font-[Fredoka] text-3xl font-semibold">
              {subscription?.plan || "Subscription"}
            </h2>

            <p className="mt-2 text-sm text-purple-100">
              {subscription?.billing_interval
                ? `${subscription.billing_interval} billing`
                : "Organisation subscription"}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              subscription?.status === "active"
                ? "bg-white/20 text-white"
                : "bg-white text-purple-800"
            }`}
          >
            {subscription?.status
              ? displayStatus(subscription.status)
              : "Loading"}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/20 pt-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-purple-100">Subscription price</p>
            <p className="mt-2 text-xl font-semibold">
              {formatMoney(
                subscription?.price,
                subscription?.currency || "NGN",
              )}
            </p>
          </div>

          <div>
            <p className="text-xs text-purple-100">Current period ends</p>
            <p className="mt-2 text-xl font-semibold">
              {formatDate(subscription?.current_period_end)}
            </p>
          </div>

          <div>
            <p className="text-xs text-purple-100">Next debit date</p>
            <p className="mt-2 text-xl font-semibold">
              {formatDate(subscription?.next_billing_date)}
            </p>
          </div>
        </div>
      </div>

      {/* Outstanding balance and failed payments */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
              <FiDollarSign size={21} />
            </div>

            <div>
              <p className="text-sm text-gray-500">Outstanding balance</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">
                {formatMoney(
                  subscription?.outstanding_amount,
                  subscription?.currency || "NGN",
                )}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            {subscription?.outstanding_invoice_count ?? 0} outstanding
            invoice(s)
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <FiActivity size={21} />
            </div>

            <div>
              <p className="text-sm text-gray-500">Failed payment attempts</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">
                {subscription?.failed_payment_count ?? 0}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Total unsuccessful subscription payment attempts
          </p>
        </div>
      </div>

      {/* Saved payment method */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-[Fredoka] text-xl font-semibold text-gray-900">
              Payment method
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Card authorised for automatic subscription payments.
            </p>
          </div>

          <FiCreditCard className="text-purple-700" size={25} />
        </div>

        {card?.has_saved_card ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-100 bg-purple-50/60 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-purple-700">
                <FiCreditCard size={24} />
              </div>

              <div>
                <p className="font-semibold text-gray-900">
                  {card.type || "Bank card"} ending in {card.last4 || "----"}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  {card.bank || "Saved card"}
                </p>
              </div>
            </div>

            <div className="text-sm text-gray-600">
              <p className="text-xs text-gray-400">Expiry date</p>
              <p className="mt-1 font-medium">
                {card.exp_month && card.exp_year
                  ? `${String(card.exp_month).padStart(2, "0")}/${card.exp_year}`
                  : "Not available"}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-5 text-center">
            <FiCreditCard className="mx-auto text-gray-400" size={28} />
            <p className="mt-3 font-medium text-gray-800">
              No saved payment card
            </p>
            <p className="mt-1 text-sm text-gray-500">
              A reusable card is required for automatic subscription payments.
            </p>
          </div>
        )}
      </section>

      {/* Payment response */}
      {paymentMessage && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            paymentMessage.type === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {paymentMessage.text}
        </div>
      )}

      {/* Outstanding invoices */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-[Fredoka] text-xl font-semibold text-gray-900">
              Subscription invoices
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              View outstanding invoices and settle failed payments.
            </p>
          </div>

          <button
            type="button"
            onClick={onRefreshInvoices}
            disabled={invoicesLoading}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            {invoicesLoading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {invoicesLoading && invoices.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-500">
            Loading invoices...
          </div>
        ) : invoicesError ? (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p>{invoicesError}</p>
            <button
              type="button"
              onClick={onRefreshInvoices}
              className="mt-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : invoices.length === 0 ? (
          <div className="py-10 text-center">
            <FiCheckCircle className="mx-auto text-green-600" size={32} />
            <p className="mt-3 font-semibold text-gray-800">No invoices yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Your subscription invoices will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {invoices.map((invoice) => {
              const failure = latestFailure(invoice);

              const canPay =
                invoice.can_pay_now &&
                !invoice.has_pending_attempt &&
                payingInvoiceId !== invoice.id;

              return (
                <div
                  key={invoice.id}
                  className="rounded-xl border border-gray-100 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {invoice.plan} subscription
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {formatDate(invoice.period_start)} –{" "}
                        {formatDate(invoice.period_end)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(invoice.status)}`}
                    >
                      {displayStatus(invoice.status)}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-400">Invoice amount</p>
                      <p className="mt-1 text-xl font-semibold text-gray-900">
                        {formatMoney(invoice.amount, invoice.currency)}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        Due: {formatDate(invoice.due_date)}
                      </p>
                    </div>

                    {invoice.status !== "paid" && (
                      <button
                        type="button"
                        disabled={!canPay}
                        onClick={() => onPayInvoice(invoice.id)}
                        className="rounded-xl bg-purple-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {payingInvoiceId === invoice.id
                          ? "Processing..."
                          : invoice.has_pending_attempt
                            ? "Payment pending"
                            : invoice.can_pay_now
                              ? "Pay now"
                              : "Not available"}
                      </button>
                    )}
                  </div>

                  {invoice.status === "paid" && invoice.paid_at && (
                    <p className="mt-3 text-xs text-green-700">
                      Paid on {formatDate(invoice.paid_at)}
                    </p>
                  )}

                  {failure?.failure_reason && (
                    <div className="mt-4 rounded-lg bg-red-50 p-3">
                      <p className="text-xs font-semibold text-red-700">
                        Previous payment failed
                      </p>
                      <p className="mt-1 text-sm text-red-600">
                        {failure.failure_reason}
                      </p>
                    </div>
                  )}

                  {invoice.has_pending_attempt && (
                    <p className="mt-3 text-xs text-amber-700">
                      A payment attempt is awaiting confirmation. Please wait
                      before trying again.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Payment history */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-[Fredoka] text-xl font-semibold text-gray-900">
              Payment history
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              A record of subscription payment attempts.
            </p>
          </div>

          <button
            type="button"
            onClick={onRefreshHistory}
            disabled={historyLoading}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            {historyLoading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {historyLoading && paymentHistory.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-500">
            Loading payment history...
          </div>
        ) : historyError ? (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p>{historyError}</p>
            <button
              type="button"
              onClick={onRefreshHistory}
              className="mt-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : paymentHistory.length === 0 ? (
          <div className="py-10 text-center">
            <FiCreditCard className="mx-auto text-gray-400" size={30} />
            <p className="mt-3 font-semibold text-gray-800">
              No payment history
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Your subscription payment records will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {paymentHistory.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-100 p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">
                    {payment.plan} subscription
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(payment.attempted_at)}
                  </p>

                  <p className="mt-1 break-all text-xs text-gray-400">
                    Ref: {payment.reference}
                  </p>

                  {payment.failure_reason && (
                    <p className="mt-2 text-xs text-red-600">
                      {payment.failure_reason}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    {formatMoney(payment.amount, payment.currency)}
                  </p>

                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(payment.status)}`}
                  >
                    {displayStatus(payment.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

interface ContributionsSectionProps {
  data: OrganisationContributionsResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

function ContributionsSection({
  data,
  loading,
  error,
  onRefresh,
}: ContributionsSectionProps) {
  const formatAmount = (amount: string, currency: string) => {
    const value = Number(amount);

    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number.isFinite(value) ? value : 0);
    } catch {
      return `${currency} ${value.toLocaleString("en-NG")}`;
    }
  };

  return (
    <div className="space-y-7">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-fredoka text-2xl font-semibold text-zinc-900">
            Contributions
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Track the contributions raised across your campaigns.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* LOADING */}
      {loading && !data && (
        <div className="rounded-2xl border border-zinc-100 bg-white p-10 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-purple-100 border-t-purple-700" />
          <p className="mt-4 text-sm text-zinc-500">
            Loading your contributions...
          </p>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="mt-3 text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* DATA */}
      {data && (
        <>
          {/* TOTALS */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-purple-100 bg-linear-to-br from-purple-50 to-white p-6">
              <p className="text-sm font-medium text-purple-700">
                Total contributions
              </p>

              <h2 className="mt-3 font-fredoka text-3xl font-semibold text-zinc-900">
                {Object.keys(data.currency_totals).length === 0
                  ? "—"
                  : Object.entries(data.currency_totals).length === 1
                    ? formatAmount(
                        Object.values(data.currency_totals)[0],
                        Object.keys(data.currency_totals)[0],
                      )
                    : "Multiple currencies"}
              </h2>

              {Object.keys(data.currency_totals).length > 1 && (
                <div className="mt-3 space-y-1">
                  {Object.entries(data.currency_totals).map(
                    ([currency, amount]) => (
                      <p
                        key={currency}
                        className="text-sm font-medium text-zinc-600"
                      >
                        {formatAmount(amount, currency)}
                      </p>
                    ),
                  )}
                </div>
              )}

              <p className="mt-2 text-xs text-zinc-500">
                Combined amount raised across your campaigns, grouped by
                currency.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-100 bg-white p-6">
              <p className="text-sm font-medium text-zinc-500">
                Total campaigns
              </p>

              <h2 className="mt-3 font-fredoka text-3xl font-semibold text-zinc-900">
                {data.campaign_count}
              </h2>

              <p className="mt-2 text-xs text-zinc-500">
                Campaigns included in your contribution totals.
              </p>
            </div>
          </div>

          {/* CAMPAIGN BREAKDOWN */}
          <div className="overflow-hidden rounded-2xl border border-zinc-100 bg-white">
            <div className="border-b border-zinc-100 px-6 py-5">
              <h2 className="font-fredoka text-lg font-semibold text-zinc-900">
                Campaign breakdown
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Current amount raised by each campaign.
              </p>
            </div>

            {data.campaigns.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50">
                  <FiDollarSign className="text-xl text-purple-700" />
                </div>

                <h3 className="mt-4 font-semibold text-zinc-900">
                  No campaigns yet
                </h3>

                <p className="mt-1 text-sm text-zinc-500">
                  Your campaign contribution totals will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {data.campaigns.map((campaign) => (
                  <div
                    key={campaign.id}
                    className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-zinc-900">
                        {campaign.name}
                      </h3>

                      <p className="mt-1 text-xs capitalize text-zinc-500">
                        {campaign.status.replaceAll("_", " ")}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <p className="text-sm font-semibold text-zinc-900 sm:text-right">
                        {formatAmount(campaign.total_raised, campaign.currency)}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400 sm:text-right">
                        Amount raised
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function CrowdfundingDashboard() {
  const router = useRouter();

  const [account, setAccount] = useState<CrowdfundingAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [campaignRequestCount, setCampaignRequestCount] = useState(0);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [subscription, setSubscription] =
    useState<CrowdfundingSubscriptionResponse | null>(null);
  const [savedBankAccount, setSavedBankAccount] =
    useState<SavedOrganizationBankAccount | null>(null);

  const [bankAccountFetching, setBankAccountFetching] = useState(false);

  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [campaignStats, setCampaignStats] = useState<CampaignDashboardStats>({
    activeCampaigns: 0,
    totalContributors: 0,
    campaignViews: 0,
    totalFundsRaised: 0,
  });

  const [campaignStatsLoading, setCampaignStatsLoading] = useState(false);
  const [campaignStatsError, setCampaignStatsError] = useState("");

  const [subscriptionError, setSubscriptionError] = useState("");
  const [bankAccountModalOpen, setBankAccountModalOpen] = useState(false);

  const [billingInvoices, setBillingInvoices] = useState<
    CrowdfundingSubscriptionInvoice[]
  >([]);
  const [organisationContributions, setOrganisationContributions] =
    useState<OrganisationContributionsResponse | null>(null);

  const [contributionsLoading, setContributionsLoading] = useState(false);

  const [contributionsError, setContributionsError] = useState<string | null>(
    null,
  );

  const [billingInvoicesLoading, setBillingInvoicesLoading] = useState(false);

  const [billingInvoicesError, setBillingInvoicesError] = useState<
    string | null
  >(null);

  // Billing payment history
  const [billingPaymentHistory, setBillingPaymentHistory] = useState<
    CrowdfundingSubscriptionPayment[]
  >([]);

  const [billingHistoryLoading, setBillingHistoryLoading] = useState(false);

  const [billingHistoryError, setBillingHistoryError] = useState<string | null>(
    null,
  );

  // Manual invoice payment
  const [payingInvoiceId, setPayingInvoiceId] = useState<number | null>(null);

  const [billingPaymentMessage, setBillingPaymentMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [banks, setBanks] = useState<PaystackBank[]>([]);
  const [banksLoading, setBanksLoading] = useState(false);

  const [selectedBank, setSelectedBank] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");

  const [organisationForm, setOrganisationForm] = useState({
    organisation_name: "",
    representative_name: "",
    representative_position: "",
    about: "",
    city: "",
    country: "",
    phone_number: "",
    instagram_url: "",
    twitter_url: "",
    facebook_url: "",
    tiktok_url: "",
    youtube_url: "",
  });

  const [savingOrganisation, setSavingOrganisation] = useState(false);
  const [organisationSaveError, setOrganisationSaveError] = useState("");
  const [organisationSaveSuccess, setOrganisationSaveSuccess] = useState("");

  const [brandingUploadType, setBrandingUploadType] = useState<
    "logo" | "cover_image" | null
  >(null);

  const [brandingUploadError, setBrandingUploadError] = useState("");
  const [brandingUploadSuccess, setBrandingUploadSuccess] = useState("");

  const [bankAccountLoading, setBankAccountLoading] = useState(false);
  const [bankAccountError, setBankAccountError] = useState("");
  const [bankAccountSuccess, setBankAccountSuccess] = useState("");
  const [activeSection, setActiveSection] = useState<
    | "Overview"
    | "Account settings"
    | "Billing"
    | "Contributions"
    | "Campaign updates"
  >("Overview");

  const [logoutError, setLogoutError] = useState("");
  type OrganizationVerificationStatus =
    | "incomplete"
    | "pending"
    | "approved"
    | "rejected";

  const [organizationKYCStatus, setOrganizationKYCStatus] =
    useState<OrganizationVerificationStatus>("incomplete");

  const [organizationKYCModalOpen, setOrganizationKYCModalOpen] =
    useState(false);

  const [checkingOrganizationKYC, setCheckingOrganizationKYC] = useState(false);

  const [organizationKYCError, setOrganizationKYCError] = useState("");
  const [organizationKYCRejectionReason, setOrganizationKYCRejectionReason] =
    useState("");

  const [recentContributions, setRecentContributions] = useState<
    RecentContribution[]
  >([]);

  const [recentContributionsLoading, setRecentContributionsLoading] =
    useState(false);

  const [recentContributionsError, setRecentContributionsError] = useState("");

  const fetchAccount = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/crowdfunding/me/`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.status === 401 || response.status === 403) {
        router.replace(CROWDFUNDING_ROUTES.signin);
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load your account information.",
        );
      }

      const accountData = data.data || data.account || data.user || data;

      if (!accountData.email) {
        throw new Error("Your account information could not be retrieved.");
      }

      setAccount(accountData);
      if (accountData.account_type === "organisation") {
        setOrganisationForm({
          organisation_name: accountData.organisation_name || "",
          representative_name: accountData.representative_name || "",
          representative_position: accountData.representative_position || "",
          about: accountData.about || "",
          city: accountData.city || "",
          country: accountData.country || "",
          phone_number: accountData.phone_number ?? "",
          instagram_url: accountData.instagram_url || "",
          twitter_url: accountData.twitter_url || "",
          facebook_url: accountData.facebook_url || "",
          tiktok_url: accountData.tiktok_url || "",
          youtube_url: accountData.youtube_url || "",
        });
      }
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading your dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAccount();
  }, [fetchAccount]);

  const fetchCampaignRequestCount = useCallback(async () => {
    if (account?.account_type !== "organisation") {
      setCampaignRequestCount(0);
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organisation/campaign-requests/count/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const result: {
        success: boolean;
        data?: {
          total: number;
        };
      } = await response.json();

      if (response.ok && result.success) {
        setCampaignRequestCount(result.data?.total ?? 0);
      }
    } catch (error) {
      console.error("Failed to fetch campaign request count:", error);
    }
  }, [account?.account_type]);

  useEffect(() => {
    if (account?.account_type === "organisation") {
      void fetchCampaignRequestCount();
    }
  }, [account?.account_type, fetchCampaignRequestCount]);

  const fetchSubscription = useCallback(async () => {
    if (account?.account_type !== "organisation") {
      setSubscription(null);
      return;
    }

    setSubscriptionLoading(true);
    setSubscriptionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/subscription/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data: CrowdfundingSubscriptionResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Unable to retrieve your subscription information.");
      }

      setSubscription(data);
    } catch (error) {
      setSubscriptionError(
        error instanceof Error
          ? error.message
          : "Unable to load subscription information.",
      );
    } finally {
      setSubscriptionLoading(false);
    }
  }, [account?.account_type]);

  useEffect(() => {
    if (account?.account_type === "organisation") {
      fetchSubscription();
    }
  }, [account?.account_type, fetchSubscription]);

  const fetchBillingInvoices = useCallback(async () => {
    setBillingInvoicesLoading(true);
    setBillingInvoicesError(null);

    try {
      const response = await fetch(
        "https://api.tippified.com/api/crowdfunding/subscription/invoices/",
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load billing invoices.");
      }

      setBillingInvoices(data.invoices || []);
    } catch (error) {
      setBillingInvoicesError(
        error instanceof Error
          ? error.message
          : "Unable to load billing invoices.",
      );
    } finally {
      setBillingInvoicesLoading(false);
    }
  }, []);

  const fetchOrganisationContributions = useCallback(async () => {
    setContributionsLoading(true);
    setContributionsError(null);

    try {
      const response = await fetch(
        "https://api.tippified.com/api/crowdfunding/organisation/contributions/",
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data: OrganisationContributionsResponse & {
        message?: string;
      } = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load your campaign contributions.",
        );
      }

      setOrganisationContributions(data);
    } catch (error: unknown) {
      setContributionsError(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading contributions.",
      );
    } finally {
      setContributionsLoading(false);
    }
  }, []);

  const fetchBillingPaymentHistory = useCallback(async () => {
    setBillingHistoryLoading(true);
    setBillingHistoryError(null);

    try {
      const response = await fetch(
        "https://api.tippified.com/api/crowdfunding/subscription/payment-history/",
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load payment history.");
      }

      setBillingPaymentHistory(data.payment_history || []);
    } catch (error) {
      setBillingHistoryError(
        error instanceof Error
          ? error.message
          : "Unable to load payment history.",
      );
    } finally {
      setBillingHistoryLoading(false);
    }
  }, []);

  const handlePayBillingInvoice = async (invoiceId: number) => {
    if (payingInvoiceId !== null) return;

    setPayingInvoiceId(invoiceId);
    setBillingPaymentMessage(null);

    try {
      // Get CSRF token
      const csrfResponse = await fetch(
        "https://api.tippified.com/api/crowdfunding/csrf/",
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const csrfData: { csrfToken?: string } = await csrfResponse.json();

      if (!csrfResponse.ok || !csrfData.csrfToken) {
        throw new Error("Unable to verify your session. Please try again.");
      }

      // Charge the saved card
      const response = await fetch(
        `https://api.tippified.com/api/crowdfunding/subscription/invoices/${invoiceId}/pay/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
        },
      );

      const data: {
        success?: boolean;
        message?: string;
        detail?: string;
      } = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            data.detail ||
            "Unable to process this invoice payment.",
        );
      }

      setBillingPaymentMessage({
        type: "success",
        text: data.message || "Payment request processed successfully.",
      });
    } catch (error) {
      setBillingPaymentMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Something went wrong while processing your payment.",
      });
    } finally {
      setPayingInvoiceId(null);

      // Refresh all billing information, even after an error.
      // A payment may still be pending confirmation.
      await Promise.all([
        fetchSubscription(),
        fetchBillingInvoices(),
        fetchBillingPaymentHistory(),
      ]);
    }
  };

  useEffect(() => {
    if (
      account?.account_type !== "organisation" ||
      activeSection !== "Billing"
    ) {
      return;
    }

    fetchBillingInvoices();
    fetchBillingPaymentHistory();
    fetchSubscription();
  }, [
    account?.account_type,
    activeSection,
    fetchBillingInvoices,
    fetchBillingPaymentHistory,
    fetchSubscription,
  ]);

  useEffect(() => {
    if (
      account?.account_type !== "organisation" ||
      activeSection !== "Contributions"
    ) {
      return;
    }

    fetchOrganisationContributions();
  }, [account?.account_type, activeSection, fetchOrganisationContributions]);

  const handleStartCampaign = async () => {
    if (account?.account_type !== "organisation") {
      return;
    }

    setCheckingOrganizationKYC(true);
    setOrganizationKYCError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organization-kyc/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data: {
        verification_status?: OrganizationVerificationStatus;
        rejection_reason?: string;
        detail?: string;
      } = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to check your organisation verification.",
        );
      }

      const validStatuses: OrganizationVerificationStatus[] = [
        "incomplete",
        "pending",
        "approved",
        "rejected",
      ];

      const status = validStatuses.includes(
        data.verification_status as OrganizationVerificationStatus,
      )
        ? (data.verification_status as OrganizationVerificationStatus)
        : "incomplete";

      setOrganizationKYCStatus(status);
      setOrganizationKYCRejectionReason(data.rejection_reason || "");

      // Approved organisations can proceed directly to campaign creation.
      if (status === "approved") {
        router.push("/organization-crowdfunding-campaign");
        return;
      }

      // Other verification statuses display the appropriate modal.
      setOrganizationKYCModalOpen(true);
    } catch (error) {
      setOrganizationKYCError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );

      setOrganizationKYCModalOpen(true);
    } finally {
      setCheckingOrganizationKYC(false);
    }
  };

  const accountName = account ? getAccountName(account) : "Your account";

  const initials = getInitials(accountName) || "T";

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      // First, obtain the CSRF token required by Django.
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const csrfData = await csrfResponse.json().catch(() => ({}));

      if (!csrfResponse.ok || !csrfData.csrfToken) {
        throw new Error("Unable to verify your session. Please try again.");
      }

      // Now request logout from Django.
      const response = await fetch(`${API_BASE_URL}/api/crowdfunding/logout/`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRFToken": csrfData.csrfToken,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail ||
            data.message ||
            "We couldn't sign you out. Please try again.",
        );
      }

      // Close the modal and redirect after successful logout.
      setLogoutModalOpen(false);

      router.replace(CROWDFUNDING_ROUTES.signin);
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleNavigation = (label: string) => {
    setSidebarOpen(false);

    if (label === "Verification") {
      if (account?.account_type === "organisation") {
        router.push("/crowdfunding-organization-kyc");
      } else {
        router.push("/crowdfunding-individual-kyc");
      }

      return;
    }

    if (label === "Overview") {
      setActiveSection("Overview");
      return;
    }

    if (label === "Account settings") {
      setActiveSection("Account settings");
      return;
    }

    if (label === "Billing") {
      setActiveSection("Billing");
      return;
    }
    if (label === "Contributions") {
      setActiveSection("Contributions");
      return;
    }
    if (label === "Campaign updates") {
      setActiveSection("Campaign updates");
      return;
    }

    if (label === "My campaigns") {
      router.push("/my-campaigns");

      return;
    }

    if (label === "Campaign Requests") {
      router.push("/my-campaigns/campaign-requests");

      return;
    }

    // Other dashboard sections will be connected
    // as their respective features are implemented.
  };

  const fetchBanks = useCallback(async () => {
    setBanksLoading(true);
    setBankAccountFetching(true);
    setBankAccountError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organization/bank-account/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data: OrganizationBankAccountResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to retrieve bank details.");
      }

      setBanks(data.banks ?? []);
      setSavedBankAccount(data.bank_account ?? null);
    } catch (error) {
      setBankAccountError(
        error instanceof Error
          ? error.message
          : "Unable to retrieve bank details.",
      );
    } finally {
      setBanksLoading(false);
      setBankAccountFetching(false);
    }
  }, []);

  useEffect(() => {
    if (account?.account_type === "organisation") {
      void fetchBanks();
    }
  }, [account?.account_type, fetchBanks]);

  const fetchCampaignStats = useCallback(async () => {
    setCampaignStatsLoading(true);
    setCampaignStatsError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/my-campaigns/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data: MyCampaignsResponse = await response.json();

      if (!response.ok || !data.success || !Array.isArray(data.results)) {
        throw new Error("Unable to retrieve your campaign statistics.");
      }

      const activeCampaigns = data.results.filter(
        (campaign) => campaign.status === "active",
      );

      const totalContributors = activeCampaigns.reduce(
        (total, campaign) => total + (Number(campaign.contributor_count) || 0),
        0,
      );

      const campaignViews = activeCampaigns.reduce(
        (total, campaign) => total + (Number(campaign.view_count) || 0),
        0,
      );

      const totalFundsRaised = activeCampaigns.reduce(
        (total, campaign) => total + (Number(campaign.total_raised) || 0),
        0,
      );

      setCampaignStats({
        activeCampaigns: activeCampaigns.length,
        totalContributors,
        campaignViews,
        totalFundsRaised,
      });
    } catch (error) {
      setCampaignStatsError(
        error instanceof Error
          ? error.message
          : "Unable to load campaign statistics.",
      );
    } finally {
      setCampaignStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (account?.account_type === "organisation") {
      void fetchCampaignStats();
    }
  }, [account?.account_type, fetchCampaignStats]);

  const fetchRecentContributions = useCallback(async () => {
    setRecentContributionsLoading(true);
    setRecentContributionsError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organization/recent-contributions/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const data: RecentContributionsResponse = await response.json();

      if (!response.ok || !data.success || !Array.isArray(data.results)) {
        throw new Error("Unable to retrieve recent contributions.");
      }

      setRecentContributions(data.results);
    } catch (error) {
      setRecentContributionsError(
        error instanceof Error
          ? error.message
          : "Unable to load recent contributions.",
      );
    } finally {
      setRecentContributionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (account?.account_type === "organisation") {
      void fetchRecentContributions();
    }
  }, [account?.account_type, fetchRecentContributions]);

  const handleSaveBankAccount = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!selectedBank || !bankAccountNumber.trim()) {
      setBankAccountError(
        "Please select a bank and enter your account number.",
      );
      return;
    }

    setBankAccountLoading(true);
    setBankAccountError("");
    setBankAccountSuccess("");

    try {
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        },
      );

      const csrfData: { csrfToken?: string } = await csrfResponse.json();

      if (!csrfResponse.ok || !csrfData.csrfToken) {
        throw new Error("Unable to verify your session. Please try again.");
      }

      const bank = banks.find((item) => String(item.code) === selectedBank);

      if (!bank) {
        throw new Error("Please select a valid bank.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organization/bank-account/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({
            bank_name: bank.name,
            bank_code: String(bank.code),
            account_number: bankAccountNumber.trim(),
          }),
        },
      );

      const data: OrganizationBankAccountResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save your bank account.");
      }

      setBankAccountSuccess(data.message || "Bank account saved successfully.");
      await fetchBanks();
      setBankAccountNumber("");
      setSelectedBank("");
    } catch (error) {
      setBankAccountError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBankAccountLoading(false);
    }
  };

  const handleOrganisationSave = async () => {
    setSavingOrganisation(true);
    setOrganisationSaveError("");
    setOrganisationSaveSuccess("");

    try {
      // Get CSRF token
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );

      const csrfData: { csrfToken?: string } = await csrfResponse.json();

      if (!csrfResponse.ok || !csrfData.csrfToken) {
        throw new Error("Unable to verify your session. Please try again.");
      }

      // Update organisation profile
      const response = await fetch(`${API_BASE_URL}/api/crowdfunding/me/`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRFToken": csrfData.csrfToken,
        },
        body: JSON.stringify(organisationForm),
      });

      const result: {
        success?: boolean;
        message?: string;
        detail?: string;
        data?: Partial<CrowdfundingAccount>;
      } = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.detail ||
            result.message ||
            "Unable to update organisation settings.",
        );
      }

      if (result.data) {
        setAccount((previous) =>
          previous ? { ...previous, ...result.data } : previous,
        );
      }

      setOrganisationSaveSuccess(
        result.message || "Organisation settings updated successfully.",
      );
    } catch (error) {
      setOrganisationSaveError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSavingOrganisation(false);
    }
  };

  const handleBrandingUpload = async (
    file: File,
    imageType: "logo" | "cover_image",
  ) => {
    setBrandingUploadType(imageType);
    setBrandingUploadError("");
    setBrandingUploadSuccess("");

    try {
      const maxSize = imageType === "logo" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;

      if (file.size > maxSize) {
        throw new Error(
          `The ${imageType === "logo" ? "logo" : "cover image"} must not exceed ${
            imageType === "logo" ? "5MB" : "10MB"
          }.`,
        );
      }

      const extensionMap: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      };

      const extension = extensionMap[file.type];

      if (!extension) {
        throw new Error("Please select a JPG, PNG or WebP image.");
      }

      // Retrieve CSRF token
      const csrfResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/csrf/`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );

      const csrfData: { csrfToken?: string } = await csrfResponse.json();

      if (!csrfResponse.ok || !csrfData.csrfToken) {
        throw new Error("Unable to verify your session. Please try again.");
      }

      // Request a presigned R2 upload URL
      const uploadUrlResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organisations/branding/upload-url/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({
            image_type: imageType,
            extension,
            content_type: file.type,
            file_size: file.size,
          }),
        },
      );

      const uploadUrlResult = await uploadUrlResponse.json();

      if (!uploadUrlResponse.ok || !uploadUrlResult.success) {
        throw new Error(
          uploadUrlResult.detail ||
            uploadUrlResult.message ||
            "Unable to prepare image upload.",
        );
      }

      const {
        upload_url,
        object_key,
        headers,
      }: {
        upload_url: string;
        object_key: string;
        headers: Record<string, string>;
      } = uploadUrlResult.data;

      // Upload directly to Cloudflare R2
      const storageResponse = await fetch(upload_url, {
        method: "PUT",
        headers,
        body: file,
      });

      if (!storageResponse.ok) {
        throw new Error("Image upload failed. Please try again.");
      }

      // Complete upload and save image to organisation account
      const completeResponse = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organisations/branding/complete/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": csrfData.csrfToken,
          },
          body: JSON.stringify({
            image_type: imageType,
            object_key,
          }),
        },
      );

      const completeResult = await completeResponse.json();

      if (!completeResponse.ok || !completeResult.success) {
        throw new Error(
          completeResult.detail ||
            completeResult.message ||
            "Unable to save organisation image.",
        );
      }

      const imageUrl: string = completeResult.data.image_url;

      setAccount((previous) =>
        previous
          ? {
              ...previous,
              [imageType === "logo" ? "logo_url" : "cover_image_url"]: imageUrl,
            }
          : previous,
      );

      setBrandingUploadSuccess(
        imageType === "logo"
          ? "Organisation logo updated successfully."
          : "Organisation cover image updated successfully.",
      );
    } catch (error) {
      setBrandingUploadError(
        error instanceof Error
          ? error.message
          : "Something went wrong while uploading the image.",
      );
    } finally {
      setBrandingUploadType(null);
    }
  };

  if (loading) {
    return (
      <main
        className={`${bricolage.className} flex min-h-screen items-center justify-center bg-[#FAF9FC]`}
      >
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100">
            <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-purple-200 border-t-[#6D28D9]" />
          </div>

          <p
            className={`${fredoka.className} mt-6 text-base font-bold text-[#190D2E]`}
          >
            Preparing your dashboard
          </p>

          <p className="mt-1.5 text-sm text-zinc-400">
            Please wait a moment...
          </p>
        </div>
      </main>
    );
  }

  if (loadError || !account) {
    return (
      <main
        className={`${bricolage.className} flex min-h-screen items-center justify-center bg-[#FAF9FC] px-5`}
      >
        <div className="w-full max-w-md rounded-[28px] border border-zinc-100 bg-white p-8 text-center shadow-xl shadow-purple-100/40 md:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <FiActivity size={26} />
          </div>

          <h2
            className={`${fredoka.className} mt-6 text-[22px] font-bold leading-tight text-[#190D2E]`}
          >
            Unable to load your dashboard
          </h2>

          <p className="mt-3 text-[15px] leading-7 text-zinc-500">
            {loadError || "We couldn't retrieve your account information."}
          </p>

          <button
            onClick={fetchAccount}
            className="mt-8 flex h-14 w-full items-center justify-center rounded-xl bg-[#6D28D9] text-[15px] font-bold text-white transition hover:bg-[#5B21B6]"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      className={`${bricolage.className} min-h-screen bg-[#FAF9FC] text-[#190D2E]`}
    >
      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#190D2E]/30 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-zinc-100 bg-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* LOGO */}
        <div className="flex h-21 items-center justify-between border-b border-zinc-100 px-7">
          <Link href="/" className="flex items-center">
            <span
              className={`${fredoka.className} text-[28px] font-bold tracking-tight text-[#5B21B6]`}
            >
              tippified<span className="text-[#A78BFA]">.</span>
            </span>
          </Link>

          <button
            onClick={() => setSidebarOpen(false)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 lg:hidden"
            aria-label="Close navigation"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* WORKSPACE */}
        <div className="px-6 pt-7">
          <div className="rounded-2xl border border-purple-100 bg-linear-to-br from-purple-50 to-white p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9] text-white">
                <FiHeart size={20} />
              </div>

              <div className="min-w-0">
                <p className="text-[15px] font-bold leading-6 text-[#190D2E]">
                  Crowdfunding
                </p>

                <p className="mt-0.5 text-[13px] leading-5 text-zinc-400">
                  Your fundraising space
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* NAVIGATION */}
        <div className="flex-1 overflow-y-auto px-5 pt-8">
          <p className="mb-3.5 px-3 text-[11px] font-bold uppercase tracking-[1.8px] text-zinc-400">
            Workspace
          </p>

          <nav className="space-y-1.5">
            {[
              ...mainNavigation,
              ...(account.account_type === "organisation"
                ? [
                    {
                      label: "Campaign Requests",
                      icon: FiUsers,
                      badge:
                        campaignRequestCount > 0
                          ? String(campaignRequestCount)
                          : undefined,
                    },
                  ]
                : []),
            ].map((item) => (
              <SidebarItem
                key={item.label}
                item={{
                  ...item,
                  active: activeSection === item.label,
                }}
                onClick={() => handleNavigation(item.label)}
              />
            ))}
          </nav>

          <p className="mb-3.5 mt-10 px-3 text-[11px] font-bold uppercase tracking-[1.8px] text-zinc-400">
            Account
          </p>

          <nav className="space-y-1.5">
            {accountNavigation.map((item) => (
              <SidebarItem
                key={item.label}
                item={{
                  ...item,
                  active: activeSection === item.label,
                }}
                onClick={() => handleNavigation(item.label)}
              />
            ))}

            {account.account_type === "organisation" && (
              <SidebarItem
                item={{
                  label: "Billing",
                  icon: FiCreditCard,
                  active: activeSection === "Billing",
                }}
                onClick={() => handleNavigation("Billing")}
              />
            )}

            {account.account_type === "organisation" && (
              <SidebarItem
                item={{
                  label: "Bank account",
                  icon: FiCreditCard,
                }}
                onClick={() => {
                  setSidebarOpen(false);
                  setBankAccountModalOpen(true);
                  setBankAccountError("");
                  setBankAccountSuccess("");
                  fetchBanks();
                }}
              />
            )}
          </nav>

          {/* HELP CARD */}
          <div className="mt-10 rounded-2xl bg-[#F8F5FF] p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7C3AED] shadow-sm">
              <FiHelpCircle size={19} />
            </div>

            <h4
              className={`${fredoka.className} mt-4 text-[15px] font-bold leading-6 text-[#190D2E]`}
            >
              Need a hand?
            </h4>

            <p className="mt-1.5 text-[13px] leading-6 text-zinc-500">
              We are here to help you make your fundraising journey easier.
            </p>

            <button
              type="button"
              className="mt-4 inline-flex items-center gap-2 text-[13px] font-bold text-[#6D28D9]"
            >
              Visit help centre
              <FiArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* SIDEBAR PROFILE */}
        <div className="border-t border-zinc-100 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-sm font-bold text-[#6D28D9]">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold leading-6 text-[#190D2E]">
                {accountName}
              </p>

              <p className="truncate text-[13px] leading-5 text-zinc-400">
                {account.email}
              </p>
            </div>

            <FiChevronRight className="text-zinc-300" size={17} />
          </div>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="min-h-screen lg:ml-72">
        {/* TOP BAR */}
        <header className="sticky top-0 z-30 flex h-21 items-center justify-between border-b border-zinc-100 bg-white/90 px-5 backdrop-blur-xl md:px-9">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-100 text-zinc-600 lg:hidden"
              aria-label="Open navigation"
            >
              <FiMenu size={20} />
            </button>

            <div>
              <p className="text-xs font-medium text-zinc-400">Workspace</p>

              <h1
                className={`${fredoka.className} mt-0.5 text-[19px] font-bold leading-6 text-[#190D2E]`}
              >
                {activeSection}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold leading-6 text-[#190D2E]">
                {account.account_type === "organisation"
                  ? "Organisation account"
                  : "Individual account"}
              </p>

              <p className="mt-0.5 text-[13px] leading-5 text-zinc-400">
                Member since {formatDate(account.created_at)}
              </p>
            </div>

            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-xl border border-zinc-100 p-1.5 pr-3.5 transition hover:bg-purple-50"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-linear-to-br from-[#7C3AED] to-[#A78BFA] text-[13px] font-bold text-white">
                  {initials}
                </div>

                <FiChevronDown size={16} className="text-zinc-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-14 w-72 rounded-2xl border border-zinc-100 bg-white p-3 shadow-[0_20px_60px_-20px_rgba(25,13,46,0.2)]">
                  <div className="border-b border-zinc-100 px-3 py-3.5">
                    <p className="truncate text-[15px] font-bold leading-6 text-[#190D2E]">
                      {accountName}
                    </p>

                    <p className="mt-1 truncate text-[13px] leading-5 text-zinc-400">
                      {account.email}
                    </p>
                  </div>

                  <div className="mt-2">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        handleNavigation("Account settings");
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left text-sm font-semibold text-zinc-600 hover:bg-purple-50 hover:text-[#6D28D9]"
                    >
                      <FiSettings size={17} />
                      Account settings
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setLogoutError("");
                        setLogoutModalOpen(true);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left text-sm font-semibold text-red-500 transition hover:bg-red-50"
                    >
                      <FiLogOut size={17} />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* DASHBOARD CONTENT */}
        <div className="mx-auto max-w-360 px-5 py-9 md:px-9 md:py-11">
          {activeSection === "Overview" && (
            <>
              {/* WELCOME */}
              <section className="mb-10">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                  <div>
                    <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-purple-100 bg-purple-50 px-3.5 py-2">
                      <span className="h-2 w-2 rounded-full bg-[#7C3AED]" />

                      <span className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#6D28D9]">
                        Your crowdfunding workspace
                      </span>
                    </div>

                    <h2
                      className={`${fredoka.className} text-[34px] font-bold leading-[1.1] tracking-tight text-[#190D2E] md:text-[42px]`}
                    >
                      Welcome back,{" "}
                      <span className="text-transparent bg-clip-text bg-linear-to-r from-[#7C3AED] to-[#A78BFA]">
                        {account.account_type === "organisation"
                          ? account.organisation_name?.split(" ")[0] || "there"
                          : account.first_name || "there"}
                      </span>
                    </h2>

                    <p className="mt-3 max-w-xl text-[15px] leading-7 text-zinc-500 md:text-base">
                      This is your space to bring meaningful causes to life,
                      connect with supporters and make every contribution count.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (account.account_type === "organisation") {
                        handleStartCampaign();
                      } else {
                        alert("Individual campaign creation is coming next.");
                      }
                    }}
                    disabled={checkingOrganizationKYC}
                    className="group flex h-14 shrink-0 items-center justify-center gap-3 rounded-xl bg-linear-to-r from-[#6D28D9] to-[#5B21B6] px-7 text-[15px] font-bold text-white shadow-[0_12px_25px_-12px_rgba(109,40,217,0.65)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-12px_rgba(109,40,217,0.8)]"
                  >
                    <FiPlus size={19} />
                    {checkingOrganizationKYC
                      ? "Checking verification..."
                      : "Create a campaign"}
                    <FiArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </button>
                </div>
              </section>

              {/* INDIVIDUAL KYC NOTICE */}
              {account.account_type === "individual" && (
                <section className="mb-8 flex flex-col gap-5 rounded-2xl border border-purple-100 bg-purple-50/70 p-6 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#6D28D9]">
                      <FiShield size={20} />
                    </div>

                    <div>
                      <h3
                        className={`${fredoka.className} text-[15px] font-bold leading-6 text-[#190D2E]`}
                      >
                        Complete your personal verification
                      </h3>

                      <p className="mt-1.5 text-sm leading-6 text-zinc-500">
                        Complete your KYC information to establish your identity
                        and build trust with your supporters.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => router.push("/crowdfunding-individual-kyc")}
                    className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-6 text-sm font-bold text-white transition hover:bg-[#5B21B6]"
                  >
                    Complete KYC
                    <FiArrowRight size={16} />
                  </button>
                </section>
              )}
              {bankAccountModalOpen && (
                <div
                  className="fixed inset-0 z-100 flex items-center justify-center bg-[#190D2E]/45 px-5 py-8 backdrop-blur-sm"
                  onClick={() => setBankAccountModalOpen(false)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="bank-account-title"
                    className="w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-2xl"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-center justify-between border-b border-zinc-100 px-7 py-6">
                      <div>
                        <h3
                          id="bank-account-title"
                          className={`${fredoka.className} text-xl font-bold text-[#190D2E]`}
                        >
                          Organisation bank account
                        </h3>

                        <p className="mt-1 text-sm text-zinc-400">
                          Add the bank account your organisation receives
                          payouts into.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setBankAccountModalOpen(false)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100"
                        aria-label="Close"
                      >
                        <FiX size={20} />
                      </button>
                    </div>

                    <form
                      onSubmit={handleSaveBankAccount}
                      className="space-y-5 p-7"
                    >
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-zinc-700">
                          Bank
                        </label>

                        <select
                          value={selectedBank}
                          onChange={(event) =>
                            setSelectedBank(event.target.value)
                          }
                          disabled={banksLoading || bankAccountLoading}
                          className="h-14 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-100 disabled:bg-zinc-50"
                        >
                          <option value="">
                            {banksLoading
                              ? "Loading banks..."
                              : "Select your bank"}
                          </option>

                          {banks.map((bank) => (
                            <option key={bank.code} value={String(bank.code)}>
                              {bank.name}
                            </option>
                          ))}
                        </select>

                        {!banksLoading && banks.length === 0 && (
                          <button
                            type="button"
                            onClick={fetchBanks}
                            className="mt-2 text-xs font-semibold text-[#6D28D9]"
                          >
                            Retry loading banks
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold text-zinc-700">
                          Account number
                        </label>

                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={10}
                          value={bankAccountNumber}
                          onChange={(event) =>
                            setBankAccountNumber(
                              event.target.value
                                .replace(/\D/g, "")
                                .slice(0, 10),
                            )
                          }
                          placeholder="Enter your 10-digit account number"
                          disabled={bankAccountLoading}
                          className="h-14 w-full rounded-xl border border-zinc-200 px-4 text-base outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                        />
                      </div>

                      <div className="rounded-xl border border-purple-100 bg-purple-50 p-4">
                        <div className="flex items-start gap-3">
                          <FiShield
                            className="mt-0.5 shrink-0 text-[#6D28D9]"
                            size={18}
                          />

                          <p className="text-xs leading-6 text-zinc-600">
                            Your account details will be resolved through
                            Paystack. The account holder&apos;s name must match
                            your registered organisation name.
                          </p>
                        </div>
                      </div>

                      {bankAccountError && (
                        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                          <p className="text-sm leading-6 text-red-600">
                            {bankAccountError}
                          </p>
                        </div>
                      )}

                      {bankAccountSuccess && (
                        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3">
                          <p className="text-sm leading-6 text-emerald-700">
                            {bankAccountSuccess}
                          </p>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={
                          bankAccountLoading ||
                          banksLoading ||
                          banks.length === 0 ||
                          !selectedBank ||
                          bankAccountNumber.length !== 10
                        }
                        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#6D28D9] text-sm font-bold text-white transition hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {bankAccountLoading ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            Verifying account...
                          </>
                        ) : (
                          <>
                            <FiCheckCircle size={17} />
                            Verify and save bank account
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* ORGANISATION KYC NOTICE */}
              {account.account_type === "organisation" && (
                <section className="mb-8 flex flex-col gap-5 rounded-2xl border border-purple-100 bg-purple-50/70 p-6 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#6D28D9]">
                      <FiShield size={20} />
                    </div>

                    <div>
                      <h3
                        className={`${fredoka.className} text-[15px] font-bold leading-6 text-[#190D2E]`}
                      >
                        Complete your organisation verification
                      </h3>

                      <p className="mt-1.5 text-sm leading-6 text-zinc-500">
                        Upload your organisation&apos;s CAC certificate to
                        verify your crowdfunding account and establish trust
                        with your supporters.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push("/crowdfunding-organization-kyc")
                    }
                    className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-6 text-sm font-bold text-white transition hover:bg-[#5B21B6]"
                  >
                    Complete Organisation KYC
                    <FiArrowRight size={16} />
                  </button>
                </section>
              )}

              {/* ORGANISATION SUBSCRIPTION */}
              {account.account_type === "organisation" && (
                <SubscriptionCard
                  data={subscription}
                  loading={subscriptionLoading}
                  error={subscriptionError}
                />
              )}

              {campaignStatsError && (
                <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                  <p className="text-sm text-red-600">{campaignStatsError}</p>
                </div>
              )}

              {/* STATISTICS */}
              <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total funds raised"
                  value={
                    campaignStatsLoading
                      ? "..."
                      : `₦${campaignStats.totalFundsRaised.toLocaleString(
                          "en-NG",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          },
                        )}`
                  }
                  description="Your fundraising total"
                  icon={FiDollarSign}
                  iconStyle="bg-purple-50 text-[#7C3AED]"
                />

                <StatCard
                  title="Active campaigns"
                  value={
                    campaignStatsLoading
                      ? "..."
                      : String(campaignStats.activeCampaigns)
                  }
                  description="Currently running campaigns"
                  icon={FiTarget}
                  iconStyle="bg-blue-50 text-blue-600"
                />

                <StatCard
                  title="Total contributors"
                  value={
                    campaignStatsLoading
                      ? "..."
                      : String(
                          campaignStats.totalContributors.toLocaleString(
                            "en-NG",
                          ),
                        )
                  }
                  description="People supporting your causes"
                  icon={FiUsers}
                  iconStyle="bg-emerald-50 text-emerald-600"
                />

                <StatCard
                  title="Campaign views"
                  value={
                    campaignStatsLoading
                      ? "..."
                      : String(
                          campaignStats.campaignViews.toLocaleString("en-NG"),
                        )
                  }
                  description="Total campaign page visits"
                  icon={FiEye}
                  iconStyle="bg-orange-50 text-orange-600"
                />
              </section>

              {/* MAIN GRID */}
              <section className="mt-8 grid gap-6 xl:grid-cols-[1.55fr_0.85fr]">
                {/* FUNDRAISING PERFORMANCE */}
                <div className="rounded-3xl border border-zinc-100 bg-white p-6 md:p-8"></div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3
                      className={`${fredoka.className} text-[18px] font-bold leading-7 text-[#190D2E]`}
                    >
                      Fundraising overview
                    </h3>

                    <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                      Track the progress of your fundraising activities.
                    </p>
                  </div>

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#7C3AED]">
                    <FiTrendingUp size={20} />
                  </div>
                </div>

                {campaignStats.activeCampaigns === 0 ? (
                  // EMPTY STATE — NO ACTIVE CAMPAIGNS
                  <div className="mt-8 flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-purple-100 bg-[#FCFAFF] px-6 py-10 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#8B5CF6] shadow-[0_8px_25px_-12px_rgba(109,40,217,0.25)]">
                      <FiActivity size={26} />
                    </div>

                    <h4
                      className={`${fredoka.className} mt-6 text-base font-bold leading-6 text-[#190D2E]`}
                    >
                      Your fundraising story starts here
                    </h4>

                    <p className="mt-2.5 max-w-sm text-sm leading-6 text-zinc-400">
                      Launch your first campaign to unlock your fundraising
                      performance, contributions and growth insights.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        if (account.account_type === "organisation") {
                          handleStartCampaign();
                        } else {
                          alert("Individual campaign creation is coming next.");
                        }
                      }}
                      disabled={checkingOrganizationKYC}
                      className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#6D28D9] hover:text-[#4C1D95]"
                    >
                      Start your first campaign
                      <FiArrowRight size={16} />
                    </button>
                  </div>
                ) : (
                  // PREMIUM STATE — ACTIVE CAMPAIGNS
                  <div className="mt-8 overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-[0_12px_40px_-24px_rgba(88,28,135,0.25)]">
                    <div className="relative overflow-hidden bg-linear-to-br from-[#190D2E] via-[#351365] to-[#6D28D9] px-6 py-7 text-white sm:px-8">
                      <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-purple-400/20 blur-3xl" />
                      <div className="absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-fuchsia-400/10 blur-3xl" />

                      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-purple-200">
                            <FiActivity size={14} />
                            Fundraising overview
                          </div>

                          <h4
                            className={`${fredoka.className} mt-3 text-2xl font-bold`}
                          >
                            Your impact is growing
                          </h4>

                          <p className="mt-2 max-w-md text-sm leading-6 text-purple-100/75">
                            Track the performance of your active campaigns and
                            see how your supporters are contributing to your
                            cause.
                          </p>
                        </div>

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                          <FiTrendingUp size={23} />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 sm:p-7">
                      <div className="rounded-xl border border-purple-100 bg-[#FCFAFF] p-5">
                        <p className="text-xs font-medium text-zinc-500">
                          Active campaigns
                        </p>
                        <p className="mt-3 text-3xl font-bold tracking-tight text-[#190D2E]">
                          {campaignStatsLoading
                            ? "..."
                            : campaignStats.activeCampaigns.toLocaleString(
                                "en-NG",
                              )}
                        </p>
                        <p className="mt-2 text-xs text-zinc-400">
                          Currently running
                        </p>
                      </div>

                      <div className="rounded-xl border border-purple-100 bg-[#FCFAFF] p-5">
                        <p className="text-xs font-medium text-zinc-500">
                          Total contributors
                        </p>
                        <p className="mt-3 text-3xl font-bold tracking-tight text-[#190D2E]">
                          {campaignStatsLoading
                            ? "..."
                            : campaignStats.totalContributors.toLocaleString(
                                "en-NG",
                              )}
                        </p>
                        <p className="mt-2 text-xs text-zinc-400">
                          Across active campaigns
                        </p>
                      </div>

                      <div className="rounded-xl border border-purple-100 bg-[#FCFAFF] p-5">
                        <p className="text-xs font-medium text-zinc-500">
                          Campaign views
                        </p>
                        <p className="mt-3 text-3xl font-bold tracking-tight text-[#190D2E]">
                          {campaignStatsLoading
                            ? "..."
                            : campaignStats.campaignViews.toLocaleString(
                                "en-NG",
                              )}
                        </p>
                        <p className="mt-2 text-xs text-zinc-400">
                          Throughout active campaigns
                        </p>
                      </div>
                    </div>

                    <div className="mx-5 mb-5 rounded-xl border border-purple-100 bg-linear-to-r from-[#FCFAFF] to-[#F5EEFF] p-5 sm:mx-7 sm:mb-7">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-zinc-600">
                            Total funds raised
                          </p>
                          <p className="mt-2 text-3xl font-bold tracking-tight text-[#6D28D9]">
                            {campaignStatsLoading
                              ? "..."
                              : `₦${campaignStats.totalFundsRaised.toLocaleString(
                                  "en-NG",
                                  {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  },
                                )}`}
                          </p>
                          <p className="mt-1 text-xs text-zinc-400">
                            Combined funds raised by active campaigns
                          </p>
                        </div>

                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#8B5CF6] shadow-sm">
                          <FiTrendingUp size={20} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ACCOUNT OVERVIEW */}
                <div className="rounded-3xl border border-zinc-100 bg-white p-6 md:p-8">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3
                        className={`${fredoka.className} text-[18px] font-bold leading-7 text-[#190D2E]`}
                      >
                        Account overview
                      </h3>

                      <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                        Your crowdfunding account.
                      </p>
                    </div>

                    <FiShield className="text-[#8B5CF6]" size={21} />
                  </div>

                  <div className="mt-8 flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#7C3AED] to-[#A78BFA] text-xl font-bold text-white">
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <h4 className="truncate text-base font-bold leading-6 text-[#190D2E]">
                        {accountName}
                      </h4>

                      <p className="mt-1 truncate text-[13px] leading-5 text-zinc-400">
                        {account.email}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 space-y-5">
                    <div className="flex items-center justify-between gap-4 border-b border-zinc-50 pb-5">
                      <span className="text-sm text-zinc-400">
                        Account type
                      </span>

                      <span className="rounded-lg bg-purple-50 px-3.5 py-2 text-xs font-bold capitalize text-[#6D28D9]">
                        {account.account_type}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-b border-zinc-50 pb-5">
                      <span className="text-sm text-zinc-400">
                        Email status
                      </span>

                      <span className="flex items-center gap-2 text-sm font-bold text-emerald-600">
                        <FiCheckCircle size={15} />
                        {account.is_email_verified ? "Verified" : "Unverified"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm text-zinc-400">
                        Member since
                      </span>

                      <span className="text-sm font-semibold text-[#190D2E]">
                        {formatDate(account.created_at)}
                      </span>
                    </div>
                  </div>

                  {account.account_type === "organisation" && (
                    <div className="border-t border-zinc-100 pt-6">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-bold text-[#190D2E]">
                            Organisation bank account
                          </h4>

                          <p className="mt-1 text-xs text-zinc-400">
                            Your registered payout bank account.
                          </p>
                        </div>

                        {savedBankAccount?.verification_status ===
                        "verified" ? (
                          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-600">
                            <FiCheckCircle size={13} />
                            Verified
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-600">
                            Not added
                          </span>
                        )}
                      </div>

                      {bankAccountFetching ? (
                        <div className="mt-5 space-y-3">
                          <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-100" />
                          <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-100" />
                          <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-100" />
                        </div>
                      ) : savedBankAccount ? (
                        <div className="mt-5 space-y-4 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4">
                          <div>
                            <p className="text-xs text-zinc-400">Bank name</p>
                            <p className="mt-1 text-sm font-semibold text-[#190D2E]">
                              {savedBankAccount.bank_name}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-zinc-400">
                              Account name
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#190D2E]">
                              {savedBankAccount.account_name}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-zinc-400">
                              Account number
                            </p>
                            <p className="mt-1 text-sm font-semibold tracking-wider text-[#190D2E]">
                              {savedBankAccount.account_number}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setBankAccountError("");
                              setBankAccountSuccess("");
                              setBankAccountModalOpen(true);
                              fetchBanks();
                            }}
                            className="pt-1 text-sm font-bold text-[#7C3AED] transition hover:text-[#5B21B6]"
                          >
                            Change bank account
                          </button>
                        </div>
                      ) : (
                        <div className="mt-5 rounded-2xl border border-dashed border-purple-200 bg-purple-50/50 p-5 text-center">
                          <FiCreditCard
                            className="mx-auto text-[#8B5CF6]"
                            size={23}
                          />

                          <p className="mt-3 text-sm font-semibold text-[#190D2E]">
                            No bank account added yet
                          </p>

                          <p className="mt-1 text-xs leading-5 text-zinc-400">
                            Add your organisation&apos;s bank account to
                            complete your payout details.
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              setBankAccountError("");
                              setBankAccountSuccess("");
                              setBankAccountModalOpen(true);
                              fetchBanks();
                            }}
                            className="mt-4 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6D28D9]"
                          >
                            Add bank account
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-8 rounded-xl bg-[#F8F5FF] p-5">
                    <div className="flex items-center gap-2.5">
                      <p className="text-sm font-bold leading-6 text-[#190D2E]">
                        Your cause matters.
                      </p>
                    </div>

                    <p className="mt-2.5 text-[13px] leading-6 text-zinc-500">
                      Every great campaign begins with a purpose. Tell your
                      story and give people a reason to support it.
                    </p>
                  </div>
                </div>
              </section>

              {/* RECENT CONTRIBUTIONS */}
              {campaignStats.activeCampaigns > 0 && (
                <section className="mt-8 overflow-hidden rounded-3xl border border-zinc-100 bg-white p-6 shadow-[0_8px_35px_-28px_rgba(88,28,135,0.25)] md:p-8">
                  {/* HEADER */}
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3
                        className={`${fredoka.className} text-[18px] font-bold leading-7 text-[#190D2E]`}
                      >
                        Recent contributions
                      </h3>

                      <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                        The latest support across your active campaigns.
                      </p>
                    </div>

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#7C3AED]">
                      <FiCreditCard size={20} />
                    </div>
                  </div>

                  {/* LOADING STATE */}
                  {recentContributionsLoading && (
                    <div className="mt-7 space-y-4">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="flex animate-pulse items-center gap-3 rounded-2xl bg-[#FCFAFF] p-4"
                        >
                          <div className="h-11 w-11 shrink-0 rounded-full bg-purple-100" />

                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="h-3 w-28 rounded bg-purple-100" />
                            <div className="h-2.5 w-40 max-w-full rounded bg-zinc-100" />
                          </div>

                          <div className="h-4 w-20 rounded bg-purple-100" />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* ERROR STATE */}
                  {!recentContributionsLoading && recentContributionsError && (
                    <div className="mt-7 rounded-2xl border border-red-100 bg-red-50 px-5 py-6 text-center">
                      <p className="text-sm text-red-600">
                        {recentContributionsError}
                      </p>

                      <button
                        type="button"
                        onClick={() => void fetchRecentContributions()}
                        className="mt-3 text-sm font-semibold text-[#6D28D9] hover:text-[#4C1D95]"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {/* EMPTY STATE */}
                  {!recentContributionsLoading &&
                    !recentContributionsError &&
                    recentContributions.length === 0 && (
                      <div className="mt-7 flex min-h-40 flex-col items-center justify-center rounded-2xl bg-[#FCFAFF] px-6 py-8 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#8B5CF6] shadow-sm">
                          <FiUsers size={21} />
                        </div>

                        <h4
                          className={`${fredoka.className} mt-4 text-[15px] font-bold text-[#190D2E]`}
                        >
                          Your first contribution is on its way
                        </h4>

                        <p className="mt-1.5 max-w-sm text-[13px] leading-6 text-zinc-400">
                          When supporters contribute to your active campaigns,
                          their activity will appear here.
                        </p>
                      </div>
                    )}

                  {/* CONTRIBUTION LIST */}
                  {!recentContributionsLoading &&
                    !recentContributionsError &&
                    recentContributions.length > 0 && (
                      <div className="mt-7 divide-y divide-zinc-100">
                        {recentContributions.map((contribution) => (
                          <div
                            key={contribution.id}
                            className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
                          >
                            {/* AVATAR */}
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-purple-50 text-[#7C3AED]">
                              <FiUser size={19} />
                            </div>

                            {/* CONTRIBUTOR DETAILS */}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#190D2E]">
                                {contribution.is_anonymous
                                  ? "Anonymous supporter"
                                  : contribution.contributor_name}
                              </p>

                              <p className="mt-1 truncate text-xs text-zinc-500">
                                {contribution.campaign_name}
                              </p>

                              <p className="mt-1 text-[11px] text-zinc-400">
                                {formatContributionDate(
                                  contribution.contributed_at,
                                )}
                              </p>
                            </div>

                            {/* CONTRIBUTION AMOUNT */}
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-bold tabular-nums text-emerald-600">
                                +
                                {formatContributionAmount(
                                  contribution.amount,
                                  contribution.currency,
                                )}
                              </p>

                              <p className="mt-1 text-[10px] font-medium text-zinc-400">
                                Successful
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                  {/* FOOTER */}
                  {!recentContributionsLoading &&
                    !recentContributionsError &&
                    recentContributions.length > 0 && (
                      <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4">
                        <p className="text-xs text-zinc-400">
                          Showing latest {recentContributions.length}{" "}
                          contributions
                        </p>

                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED]">
                          Live activity
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </span>
                      </div>
                    )}
                </section>
              )}
              {/* FOOTER */}
              <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-100 py-8 text-center sm:flex-row sm:text-left">
                <p className="text-xs leading-5 text-zinc-400">
                  ©️ {new Date().getFullYear()} Tippified. All rights reserved.
                </p>

                <div className="flex items-center gap-5 text-xs font-medium text-zinc-400">
                  <Link href="/" className="transition hover:text-[#6D28D9]">
                    Visit Tippified
                  </Link>

                  <span className="flex items-center gap-1.5">
                    <FiShield size={13} />
                    Secure crowdfunding
                  </span>
                </div>
              </footer>
            </>
          )}
          {activeSection === "Account settings" && (
            <div className="mx-auto max-w-360 px-5 py-9 md:px-9 md:py-11">
              {account?.account_type === "organisation" ? (
                <div className="space-y-8">
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-gray-900">
                        Organisation branding
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        Upload your organisation logo and cover image. These
                        images help identify your organisation on Tippified.
                      </p>
                    </div>

                    {/* COVER IMAGE */}
                    <div className="mb-8">
                      <h3 className="mb-3 text-sm font-semibold text-gray-800">
                        Cover image
                      </h3>

                      <div className="relative flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50">
                        {account.cover_image_url ? (
                          <Image
                            src={account.cover_image_url}
                            alt="Organisation cover"
                            fill
                            sizes="(max-width: 768px) 100vw, 1200px"
                            className="object-cover"
                          />
                        ) : (
                          <p className="text-sm text-gray-400">
                            No cover image uploaded
                          </p>
                        )}
                      </div>

                      <label className="mt-3 inline-flex cursor-pointer items-center justify-center rounded-lg bg-purple-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-purple-800">
                        {brandingUploadType === "cover_image"
                          ? "Uploading cover image..."
                          : "Upload cover image"}

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={brandingUploadType !== null}
                          onChange={(event) => {
                            const file = event.target.files?.[0];

                            if (file) {
                              void handleBrandingUpload(file, "cover_image");
                            }

                            event.target.value = "";
                          }}
                        />
                      </label>

                      <p className="mt-2 text-xs text-gray-500">
                        JPG, PNG or WebP. Maximum size: 10MB.
                      </p>
                    </div>

                    {/* ORGANISATION LOGO */}
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-gray-800">
                        Organisation logo
                      </h3>

                      <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50">
                        {account.logo_url ? (
                          <Image
                            src={account.logo_url}
                            alt="Organisation logo"
                            fill
                            sizes="128px"
                            className="object-contain"
                          />
                        ) : (
                          <span className="px-3 text-center text-xs text-gray-400">
                            No logo uploaded
                          </span>
                        )}
                      </div>

                      <label className="mt-3 inline-flex cursor-pointer items-center justify-center rounded-lg border border-purple-200 bg-purple-50 px-4 py-2.5 text-sm font-medium text-purple-700 transition hover:bg-purple-100">
                        {brandingUploadType === "logo"
                          ? "Uploading logo..."
                          : "Upload logo"}

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={brandingUploadType !== null}
                          onChange={(event) => {
                            const file = event.target.files?.[0];

                            if (file) {
                              void handleBrandingUpload(file, "logo");
                            }

                            event.target.value = "";
                          }}
                        />
                      </label>

                      <p className="mt-2 text-xs text-gray-500">
                        JPG, PNG or WebP. Maximum size: 5MB.
                      </p>
                    </div>

                    {brandingUploadError && (
                      <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                        {brandingUploadError}
                      </p>
                    )}

                    {brandingUploadSuccess && (
                      <p className="mt-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                        {brandingUploadSuccess}
                      </p>
                    )}
                  </section>
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-gray-900">
                        Organisation profile
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        Update your organisation&apos;s information and public
                        profile.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      {/* ORGANISATION NAME */}
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Organisation name
                        </label>
                        <input
                          type="text"
                          value={organisationForm.organisation_name}
                          onChange={(event) =>
                            setOrganisationForm((previous) => ({
                              ...previous,
                              organisation_name: event.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                          placeholder="Enter organisation name"
                        />
                      </div>

                      {/* REPRESENTATIVE NAME */}
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Representative name
                        </label>
                        <input
                          type="text"
                          value={organisationForm.representative_name}
                          onChange={(event) =>
                            setOrganisationForm((previous) => ({
                              ...previous,
                              representative_name: event.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                          placeholder="Enter representative name"
                        />
                      </div>

                      {/* REPRESENTATIVE POSITION */}
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Representative position
                        </label>
                        <input
                          type="text"
                          value={organisationForm.representative_position}
                          onChange={(event) =>
                            setOrganisationForm((previous) => ({
                              ...previous,
                              representative_position: event.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                          placeholder="e.g. Founder, Director"
                        />
                      </div>

                      {/* CITY */}
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          City
                        </label>
                        <input
                          type="text"
                          value={organisationForm.city}
                          onChange={(event) =>
                            setOrganisationForm((previous) => ({
                              ...previous,
                              city: event.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                          placeholder="Enter city"
                        />
                      </div>

                      {/* COUNTRY */}
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Country
                        </label>
                        <input
                          type="text"
                          value={organisationForm.country}
                          onChange={(event) =>
                            setOrganisationForm((previous) => ({
                              ...previous,
                              country: event.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                          placeholder="Enter country"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold text-zinc-700">
                          Organisation phone number
                        </label>

                        <input
                          type="tel"
                          value={organisationForm.phone_number}
                          onChange={(e) =>
                            setOrganisationForm((prev) => ({
                              ...prev,
                              phone_number: e.target.value,
                            }))
                          }
                          placeholder="Enter organisation phone number"
                          className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-base outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                        />
                      </div>

                      {/* ABOUT */}
                      <div className="md:col-span-2">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          About organisation
                        </label>
                        <textarea
                          rows={5}
                          value={organisationForm.about}
                          onChange={(event) =>
                            setOrganisationForm((previous) => ({
                              ...previous,
                              about: event.target.value,
                            }))
                          }
                          className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                          placeholder="Tell people about your organisation..."
                        />
                      </div>
                      {/* SOCIAL MEDIA PROFILES */}
                      <div className="md:col-span-2 border-t border-gray-100 pt-6">
                        <div className="mb-5">
                          <h3 className="text-sm font-semibold text-gray-900">
                            Social media profiles
                          </h3>
                          <p className="mt-1 text-sm text-gray-500">
                            Add your organisation&apos;s social media links.
                            Leave any field empty if you do not use that
                            platform or do not have it.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          {[
                            {
                              key: "instagram_url",
                              label: "Instagram",
                              placeholder:
                                "https://instagram.com/yourorganisation",
                            },
                            {
                              key: "twitter_url",
                              label: "Twitter / X",
                              placeholder: "https://x.com/yourorganisation",
                            },
                            {
                              key: "facebook_url",
                              label: "Facebook",
                              placeholder:
                                "https://facebook.com/yourorganisation",
                            },
                            {
                              key: "tiktok_url",
                              label: "TikTok",
                              placeholder:
                                "https://tiktok.com/@yourorganisation",
                            },
                            {
                              key: "youtube_url",
                              label: "YouTube",
                              placeholder:
                                "https://youtube.com/@yourorganisation",
                            },
                          ].map((social) => (
                            <div key={social.key}>
                              <label className="mb-2 block text-sm font-medium text-gray-700">
                                {social.label}
                              </label>
                              <input
                                type="url"
                                value={
                                  organisationForm[
                                    social.key as keyof typeof organisationForm
                                  ]
                                }
                                onChange={(event) =>
                                  setOrganisationForm((previous) => ({
                                    ...previous,
                                    [social.key]: event.target.value,
                                  }))
                                }
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                                placeholder={social.placeholder}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {organisationSaveError && (
                      <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                        {organisationSaveError}
                      </p>
                    )}

                    {organisationSaveSuccess && (
                      <p className="mt-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                        {organisationSaveSuccess}
                      </p>
                    )}

                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
                        onClick={handleOrganisationSave}
                        disabled={savingOrganisation}
                        className="rounded-lg bg-purple-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingOrganisation
                          ? "Saving changes..."
                          : "Save changes"}
                      </button>
                    </div>
                  </section>
                </div>
              ) : (
                <div className="rounded-2xl border border-gray-200 bg-white p-6">
                  <p className="text-sm text-gray-600">
                    Organisation settings are only available for organisation
                    accounts.
                  </p>
                </div>
              )}
            </div>
          )}
          {activeSection === "Billing" &&
            account.account_type === "organisation" && (
              <BillingSection
                subscription={subscription?.subscription ?? null}
                invoices={billingInvoices}
                invoicesLoading={billingInvoicesLoading}
                invoicesError={billingInvoicesError}
                paymentHistory={billingPaymentHistory}
                historyLoading={billingHistoryLoading}
                historyError={billingHistoryError}
                payingInvoiceId={payingInvoiceId}
                paymentMessage={billingPaymentMessage}
                onPayInvoice={handlePayBillingInvoice}
                onRefreshInvoices={fetchBillingInvoices}
                onRefreshHistory={fetchBillingPaymentHistory}
              />
            )}
          {/* CONTRIBUTIONS */}
          {activeSection === "Contributions" &&
            account.account_type === "organisation" && (
              <ContributionsSection
                data={organisationContributions}
                loading={contributionsLoading}
                error={contributionsError}
                onRefresh={fetchOrganisationContributions}
              />
            )}
        </div>
      </div>

      {/* ORGANISATION KYC MODAL */}
      {organizationKYCModalOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-[#190D2E]/45 px-5 backdrop-blur-sm"
          onClick={() => setOrganizationKYCModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="organization-kyc-modal-title"
            className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_30px_100px_-25px_rgba(25,13,46,0.35)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative flex justify-center px-8 pt-10">
              <button
                type="button"
                onClick={() => setOrganizationKYCModalOpen(false)}
                className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
                aria-label="Close modal"
              >
                <FiX size={20} />
              </button>

              <div
                className={`flex h-18 w-18 items-center justify-center rounded-[22px] ${
                  organizationKYCError || organizationKYCStatus === "rejected"
                    ? "bg-red-50 text-red-500"
                    : organizationKYCStatus === "approved"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-purple-50 text-[#6D28D9]"
                }`}
              >
                {organizationKYCStatus === "approved" ? (
                  <FiCheckCircle size={30} />
                ) : (
                  <FiShield size={30} />
                )}
              </div>
            </div>

            <div className="px-8 pb-9 pt-6 text-center">
              <h3
                id="organization-kyc-modal-title"
                className={`${fredoka.className} text-[24px] font-bold leading-tight tracking-tight text-[#190D2E]`}
              >
                {organizationKYCError
                  ? "Unable to verify your account"
                  : organizationKYCStatus === "approved"
                    ? "Organisation verified"
                    : organizationKYCStatus === "pending"
                      ? "Verification in progress"
                      : organizationKYCStatus === "rejected"
                        ? "Verification needs attention"
                        : "Complete your organisation verification"}
              </h3>

              <p className="mx-auto mt-3.5 max-w-sm text-[15px] leading-7 text-zinc-500">
                {organizationKYCError
                  ? organizationKYCError
                  : organizationKYCStatus === "approved"
                    ? "Your organisation has successfully passed verification. You are eligible to start a crowdfunding campaign."
                    : organizationKYCStatus === "pending"
                      ? "Your CAC certificate has been submitted and is currently being reviewed. You can start a campaign once your organisation receives approval."
                      : organizationKYCStatus === "rejected"
                        ? "Your organisation verification was not approved. Please review the reason below and update your verification information."
                        : "Before you can start a crowdfunding campaign, your organisation must complete KYC verification and receive approval from Tippified."}
              </p>

              {organizationKYCStatus === "rejected" &&
                organizationKYCRejectionReason && (
                  <div className="mt-6 rounded-xl border border-red-100 bg-red-50 px-5 py-4 text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-red-500">
                      Reason for rejection
                    </p>

                    <p className="mt-2.5 text-sm leading-6 text-red-700">
                      {organizationKYCRejectionReason}
                    </p>
                  </div>
                )}

              <div className="mt-9 space-y-3">
                {!organizationKYCError &&
                  organizationKYCStatus !== "approved" && (
                    <button
                      type="button"
                      onClick={() => {
                        setOrganizationKYCModalOpen(false);
                        router.push("/crowdfunding-organization-kyc");
                      }}
                      className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#6D28D9] text-[15px] font-bold text-white transition hover:bg-[#5B21B6]"
                    >
                      {organizationKYCStatus === "pending"
                        ? "View verification status"
                        : organizationKYCStatus === "rejected"
                          ? "Review and resubmit KYC"
                          : "Complete organisation KYC"}

                      <FiArrowRight size={17} />
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => setOrganizationKYCModalOpen(false)}
                  className="flex h-14 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white text-[15px] font-bold text-zinc-600 transition hover:bg-zinc-50"
                >
                  {organizationKYCStatus === "approved" ? "Continue" : "Close"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIGN OUT CONFIRMATION MODAL */}
      {logoutModalOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-[#190D2E]/40 px-5 backdrop-blur-sm"
          onClick={() => {
            if (!isLoggingOut) {
              setLogoutModalOpen(false);
              setLogoutError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            className="w-full max-w-105 overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_30px_100px_-25px_rgba(25,13,46,0.35)] animate-in fade-in zoom-in-95 duration-200"
            onClick={(event) => event.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="relative flex justify-center px-8 pt-9">
              <button
                type="button"
                onClick={() => {
                  if (!isLoggingOut) {
                    setLogoutModalOpen(false);
                    setLogoutError("");
                  }
                }}
                disabled={isLoggingOut}
                className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40"
                aria-label="Close confirmation"
              >
                <FiX size={20} />
              </button>

              <div className="flex h-18 w-18 items-center justify-center rounded-[22px] bg-red-50 text-red-500 ring-8 ring-red-50/50">
                <FiLogOut size={29} />
              </div>
            </div>

            {/* MODAL CONTENT */}
            <div className="px-8 pb-9 pt-6 text-center">
              <h3
                id="logout-modal-title"
                className={`${fredoka.className} text-[24px] font-bold leading-tight tracking-tight text-[#190D2E]`}
              >
                Sign out of Tippified?
              </h3>

              <p className="mx-auto mt-3.5 max-w-75 text-[15px] leading-7 text-zinc-500">
                Are you sure you want to sign out of your crowdfunding account?
                You will need to sign in again to access your dashboard.
              </p>

              {logoutError && (
                <div className="mt-6 rounded-xl border border-red-100 bg-red-50 px-5 py-4 text-left">
                  <p className="text-sm leading-6 text-red-600">
                    {logoutError}
                  </p>
                </div>
              )}

              {/* ACTION BUTTONS */}
              <div className="mt-9 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLogoutModalOpen(false);
                    setLogoutError("");
                  }}
                  disabled={isLoggingOut}
                  className="flex h-14 items-center justify-center rounded-xl border border-zinc-200 bg-white text-[15px] font-bold text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="flex h-14 items-center justify-center gap-2 rounded-xl bg-[#6D28D9] text-[15px] font-bold text-white shadow-[0_10px_20px_-10px_rgba(109,40,217,0.7)] transition hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isLoggingOut ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Signing out...
                    </>
                  ) : (
                    <>
                      <FiLogOut size={17} />
                      Yes, sign out
                    </>
                  )}
                </button>
              </div>

              <p className="mt-7 text-[11px] font-medium uppercase tracking-[1.5px] text-zinc-300">
                Tippified · Secure crowdfunding
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
