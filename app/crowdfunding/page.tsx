import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
export const metadata: Metadata = {
  title: "Explore Fundraising Campaigns | Tippified",
  description:
    "Discover fundraising campaigns on Tippified. Explore health, education, community and other causes, and support campaigns making a difference.",
  alternates: {
    canonical: "https://www.tippified.com/crowdfunding",
  },
  openGraph: {
    title: "Explore Fundraising Campaigns | Tippified",
    description:
      "Discover campaigns, explore causes and support meaningful fundraising efforts on Tippified.",
    url: "https://www.tippified.com/crowdfunding",
    siteName: "Tippified",
    type: "website",
  },
};

const API_BASE_URL = "https://api.tippified.com";

interface CampaignCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
}

interface ExploreCampaign {
  id: number;
  name: string;
  slug: string;
  about: string;
  category: CampaignCategory | null;
  location: string | null;
  target_amount: string;
  total_raised: string;
  currency: string;
  progress_percentage: number;
  banner_url: string | null;
  published_at: string | null;
  start_date: string | null;
  end_date: string | null;
  organisation: {
    name: string;
    slug: string;
  };
  placement: {
    type: "featured" | "urgent" | "critical";
    starts_at: string;
    expires_at: string;
  } | null;
}

interface ExploreResponse {
  success: boolean;
  date: string;
  sections: {
    featured: ExploreCampaign[];
    urgent: ExploreCampaign[];
    critical: ExploreCampaign[];
    discover: ExploreCampaign[];
  };
  filters: {
    category: string | null;
  };
}

interface SectionConfig {
  key: "featured" | "urgent" | "critical" | "discover";
  title: string;
  description: string;
  tag: string;
}

const SECTIONS: SectionConfig[] = [
  {
    key: "featured",
    title: "Featured Campaigns",
    description: "Campaigns receiving special visibility on Tippified.",
    tag: "Featured",
  },
  {
    key: "urgent",
    title: "Urgent Campaigns",
    description: "Causes that need attention soon.",
    tag: "Urgent",
  },
  {
    key: "critical",
    title: "Critical Campaigns",
    description: "Campaigns facing particularly pressing needs.",
    tag: "Critical",
  },
  {
    key: "discover",
    title: "discover Campaigns",
    description:
      "Explore more active campaigns from organisations and individuals on Tippified.",
    tag: "Discover",
  },
];

async function getExploreData(
  category: string | null,
): Promise<ExploreResponse | null> {
  try {
    const query = category ? `?category=${encodeURIComponent(category)}` : "";

    const response = await fetch(
      `${API_BASE_URL}/api/crowdfunding/explore/${query}`,
      {
        next: { revalidate: 60 },
      },
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as ExploreResponse;
  } catch (error) {
    console.error("Failed to fetch crowdfunding Explore data:", error);
    return null;
  }
}

async function getPublicCategories(): Promise<CampaignCategory[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/crowdfunding/public/categories/`,
      {
        next: { revalidate: 300 },
      },
    );

    if (!response.ok) {
      return [];
    }

    const data: unknown = await response.json();

    if (!Array.isArray(data)) {
      return [];
    }

    return data as CampaignCategory[];
  } catch (error) {
    console.error("Failed to fetch public campaign categories:", error);
    return [];
  }
}

function formatCurrency(amount: string, currency: string): string {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return `${currency} ${amount}`;
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toLocaleString("en-NG")}`;
  }
}

function formatDate(date: string | null): string {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not specified";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(parsedDate);
}

function formatCurrentDate(date: string | null): string {
  const parsedDate = date ? new Date(date) : new Date();

  return new Intl.DateTimeFormat("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(parsedDate);
}

function CampaignCard({
  campaign,
  tag,
}: {
  campaign: ExploreCampaign;
  tag: string;
}) {
  const progress = Math.min(
    100,
    Math.max(0, campaign.progress_percentage || 0),
  );

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg">
      <Link
        href={`/campaign/${campaign.slug}`}
        className="relative block aspect-16/10 overflow-hidden bg-gray-100"
        aria-label={`View ${campaign.name} campaign`}
      >
        {campaign.banner_url ? (
          <Image
            src={campaign.banner_url}
            alt={campaign.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-linear-to-br from-purple-100 to-indigo-100">
            <span className="text-3xl font-bold text-purple-300">T</span>
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-full bg-purple-700 px-3 py-1 text-xs font-semibold text-white">
          {tag}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {campaign.category && (
          <Link
            href={`/crowdfunding?category=${encodeURIComponent(
              campaign.category.slug,
            )}`}
            className="mb-2 w-fit text-xs font-semibold uppercase tracking-wide text-purple-700 hover:text-purple-900"
          >
            {campaign.category.name}
          </Link>
        )}

        <Link href={`/campaign/${campaign.slug}`}>
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-gray-900 transition group-hover:text-purple-700">
            {campaign.name}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600">
          {campaign.about}
        </p>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-purple-700">
              {progress.toFixed(0)}% raised
            </span>
            <span className="text-gray-500">
              {formatCurrency(campaign.total_raised, campaign.currency)}
            </span>
          </div>

          <div
            className="h-2 overflow-hidden rounded-full bg-gray-100"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${progress.toFixed(0)} percent of target raised`}
          >
            <div
              className="h-full rounded-full bg-purple-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-gray-500">
            <span>Target</span>
            <span className="font-semibold text-gray-800">
              {formatCurrency(campaign.target_amount, campaign.currency)}
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2 border-t border-gray-100 pt-3 text-xs text-gray-500">
          <div className="flex justify-between gap-2">
            <span>Published</span>
            <span>{formatDate(campaign.published_at)}</span>
          </div>

          <div className="flex justify-between gap-2">
            <span>Ends</span>
            <span>{formatDate(campaign.end_date)}</span>
          </div>
        </div>

        <div className="mt-auto border-t border-gray-100 pt-3">
          <span className="text-xs text-gray-500">Organised by</span>
          <Link
            href={`/organisations/${campaign.organisation.slug}`}
            className="mt-1 block truncate text-sm font-semibold text-gray-800 hover:text-purple-700"
          >
            {campaign.organisation.name}
          </Link>
        </div>

        <Link
          href={`/campaign/${campaign.slug}`}
          className="mt-4 flex w-full items-center justify-center rounded-xl bg-purple-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-purple-800"
        >
          View Campaign
          <span className="ml-2" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}

function CampaignSection({
  config,
  campaigns,
}: {
  config: SectionConfig;
  campaigns: ExploreCampaign[];
}) {
  if (campaigns.length === 0) {
    return null;
  }

  return (
    <section className="mt-12">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-gray-950">
              {config.title}
            </h2>
            <span className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-800">
              {campaigns.length}
            </span>
          </div>

          <p className="mt-2 text-sm text-gray-500">{config.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-5">
        {campaigns.slice(0, 10).map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            tag={config.tag}
          />
        ))}
      </div>
    </section>
  );
}

export default async function CrowdfundingExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const selectedCategory = params.category?.trim() || null;

  const [exploreData, categories] = await Promise.all([
    getExploreData(selectedCategory),
    getPublicCategories(),
  ]);

  const sections = exploreData?.sections;

  const hasCampaigns = SECTIONS.some((section) => {
    return (sections?.[section.key]?.length ?? 0) > 0;
  });

  const currentDate = formatCurrentDate(exploreData?.date ?? null);

  return (
    <main className="min-h-screen bg-[#faf9fc]">
      <div className="mx-auto max-w-360 px-4 pb-20 pt-10 sm:px-6 lg:px-10">
        <header className="overflow-hidden rounded-3xl bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8] px-6 py-10 text-white sm:px-10 sm:py-14">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-purple-200">
              Tippified Crowdfunding
            </p>

            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Discover causes.
              <br />
              Support meaningful change.
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-7 text-purple-100 sm:text-base">
              Explore fundraising campaigns from individuals and organisations
              working to make a difference. Find a cause that matters to you and
              become part of its story.
            </p>

            <div className="mt-8 border-t border-white/20 pt-5">
              <p className="text-xs font-medium uppercase tracking-widest text-purple-200">
                Today on Tippified
              </p>
              <p className="mt-2 text-xl font-semibold sm:text-2xl">
                {currentDate}
              </p>
            </div>
          </div>
        </header>

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              Explore by category
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Find campaigns supporting the causes you care about.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/crowdfunding"
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                !selectedCategory
                  ? "border-purple-700 bg-purple-700 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:border-purple-300 hover:text-purple-700"
              }`}
            >
              All campaigns
            </Link>

            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/crowdfunding?category=${encodeURIComponent(
                  category.slug,
                )}`}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  selectedCategory === category.slug
                    ? "border-purple-700 bg-purple-700 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:border-purple-300 hover:text-purple-700"
                }`}
              >
                {category.name}
              </Link>
            ))}
          </div>
        </section>

        {selectedCategory && (
          <div className="mt-8 flex items-center justify-between rounded-xl border border-purple-100 bg-purple-50 px-4 py-3">
            <p className="text-sm text-purple-900">
              Showing campaigns in{" "}
              <strong>
                {categories.find(
                  (category) => category.slug === selectedCategory,
                )?.name ?? selectedCategory}
              </strong>
            </p>

            <Link
              href="/crowdfunding"
              className="text-sm font-semibold text-purple-700 hover:text-purple-900"
            >
              Clear filter
            </Link>
          </div>
        )}

        {!exploreData && (
          <div className="mt-12 rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-bold text-gray-900">
              Campaigns are temporarily unavailable
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Please try again shortly.
            </p>
          </div>
        )}

        {exploreData && !hasCampaigns && (
          <div className="mt-12 rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center">
            <h2 className="text-xl font-bold text-gray-900">
              No campaigns to display yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              There are currently no campaigns in this selection. Please check
              back soon to discover new causes.
            </p>

            {selectedCategory && (
              <Link
                href="/crowdfunding"
                className="mt-5 inline-flex rounded-xl bg-purple-700 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-800"
              >
                Explore all campaigns
              </Link>
            )}
          </div>
        )}

        {sections &&
          SECTIONS.map((config) => (
            <CampaignSection
              key={config.key}
              config={config}
              campaigns={sections[config.key] ?? []}
            />
          ))}
      </div>
    </main>
  );
}
