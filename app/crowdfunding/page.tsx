import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FiArrowUpRight, FiMapPin } from "react-icons/fi";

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
    title: "Discover Campaigns",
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
  referenceDate,
}: {
  campaign: ExploreCampaign;
  tag: string;
  referenceDate: string | null;
}) {
  const progress = Math.min(
    100,
    Math.max(0, campaign.progress_percentage || 0),
  );

  const daysLeft =
    campaign.end_date && referenceDate
      ? Math.max(
          0,
          Math.ceil(
            (new Date(campaign.end_date).getTime() -
              new Date(referenceDate).getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-white/70 bg-white shadow-[0_8px_30px_rgba(37,16,79,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(75,33,133,0.18)]">
      <Link
        href={`/campaign/${campaign.slug}`}
        className="relative block aspect-4/3 overflow-hidden bg-purple-50"
        aria-label={`View ${campaign.name} campaign`}
      >
        {campaign.banner_url ? (
          <Image
            src={campaign.banner_url}
            alt={campaign.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition duration-500 group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8]">
            <span className="font-[Fredoka] text-4xl font-bold text-white/90">
              T
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-black/0 to-black/10" />

        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#4b2185] shadow-sm backdrop-blur">
          {tag}
        </span>

        {daysLeft !== null && (
          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
            {daysLeft === 0 ? "Ending today" : `${daysLeft}d left`}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:p-4 sm:pt-3">
        {campaign.category && (
          <span className="mb-1.5 w-fit text-[10px] font-bold uppercase tracking-[0.12em] text-[#7138a8] sm:text-[11px]">
            {campaign.category.name}
          </span>
        )}

        <Link href={`/campaign/${campaign.slug}`}>
          <h3 className="line-clamp-2 min-h-10 font-[Bricolage_Grotesque] text-[13px] font-bold leading-tight text-gray-950 transition group-hover:text-[#4b2185] sm:min-h-11 sm:text-[15px]">
            {campaign.name}
          </h3>
        </Link>

        <p className="mt-1 line-clamp-2 hidden text-[12px] leading-5 text-gray-500 sm:block sm:text-[13px]">
          {campaign.about}
        </p>

        {campaign.location && (
          <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-gray-500">
            <FiMapPin className="shrink-0 text-[#7138a8]" />
            {campaign.location}
          </p>
        )}

        <div className="mt-3">
          <div className="flex items-end justify-between gap-2">
            <p className="font-[Bricolage_Grotesque] text-[13px] font-bold leading-none text-gray-950 sm:text-[15px]">
              {formatCurrency(campaign.total_raised, campaign.currency)}
            </p>
            <p className="text-[10px] font-bold text-[#7138a8] sm:text-[11px]">
              {progress.toFixed(0)}%
            </p>
          </div>

          <div
            className="mt-2 h-1.25 overflow-hidden rounded-full bg-purple-100"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${progress.toFixed(0)} percent of target raised`}
          >
            <div
              className="h-full rounded-full bg-linear-to-r from-[#4b2185] to-[#7138a8] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-1.5 truncate text-[10px] text-gray-400 sm:text-[11px]">
            of {formatCurrency(campaign.target_amount, campaign.currency)} goal
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-purple-50 pt-2.5">
          <span className="max-w-[70%] truncate text-[11px] font-semibold text-gray-700">
            {campaign.organisation.name}
          </span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4b2185] text-white transition group-hover:bg-[#7138a8]">
            <FiArrowUpRight className="text-[14px]" />
          </span>
        </div>
      </div>
    </article>
  );
}

function CampaignSection({
  config,
  campaigns,
  referenceDate,
}: {
  config: SectionConfig;
  campaigns: ExploreCampaign[];
  referenceDate: string | null;
}) {
  if (campaigns.length === 0) {
    return null;
  }

  return (
    <section className="mt-10 sm:mt-12">
      <div className="mb-4 flex items-end justify-between gap-3 sm:mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-[Bricolage_Grotesque] text-[20px] font-bold tracking-tight text-gray-950 sm:text-2xl">
              {config.title}
            </h2>
            <span className="rounded-full bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-[#4b2185]">
              {campaigns.length}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-gray-500 sm:text-sm">
            {config.description}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
        {campaigns.slice(0, 10).map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            tag={config.tag}
            referenceDate={referenceDate}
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
      <div className="mx-auto max-w-360 px-4 pb-20 pt-6 sm:px-6 sm:pt-10 lg:px-10">
        <header className="relative overflow-hidden rounded-3x1 bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8] px-5 py-8 text-white sm:rounded-3xl sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-purple-300/20 blur-3xl" />

          <div className="relative max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-purple-200 sm:text-sm">
              Tippified Crowdfunding
            </p>

            <h1 className="mt-3 font-[Bricolage_Grotesque] text-[28px] font-bold leading-[1.1] tracking-tight sm:mt-4 sm:text-5xl">
              Discover causes.
              <br />
              Support meaningful change.
            </h1>

            <p className="mt-4 max-w-2xl text-[13px] leading-6 text-purple-100 sm:text-base sm:leading-7">
              Explore fundraising campaigns from individuals and organisations
              working to make a difference. Find a cause that matters to you and
              become part of its story.
            </p>

            <div className="mt-6 border-t border-white/20 pt-4 sm:mt-8 sm:pt-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-purple-200 sm:text-xs">
                Today on Tippified
              </p>
              <p className="mt-1.5 font-[Bricolage_Grotesque] text-lg font-bold sm:text-2xl">
                {currentDate}
              </p>
            </div>
          </div>
        </header>

        <section className="mt-8 sm:mt-10">
          <div className="mb-3 sm:mb-4">
            <h2 className="font-[Bricolage_Grotesque] text-[17px] font-bold text-gray-900 sm:text-lg">
              Explore by category
            </h2>
            <p className="mt-1 text-[13px] text-gray-500 sm:text-sm">
              Find campaigns supporting the causes you care about.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/crowdfunding"
              className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold transition sm:px-4 sm:text-sm ${
                !selectedCategory
                  ? "border-[#4b2185] bg-[#4b2185] text-white shadow-[0_8px_20px_rgba(75,33,133,0.25)]"
                  : "border-gray-200 bg-white text-gray-700 hover:border-purple-300 hover:text-[#4b2185]"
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
                className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold transition sm:px-4 sm:text-sm ${
                  selectedCategory === category.slug
                    ? "border-[#4b2185] bg-[#4b2185] text-white shadow-[0_8px_20px_rgba(75,33,133,0.25)]"
                    : "border-gray-200 bg-white text-gray-700 hover:border-purple-300 hover:text-[#4b2185]"
                }`}
              >
                {category.name}
              </Link>
            ))}
          </div>
        </section>

        {selectedCategory && (
          <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 sm:mt-8">
            <p className="text-[13px] text-purple-900 sm:text-sm">
              Showing campaigns in{" "}
              <strong>
                {categories.find(
                  (category) => category.slug === selectedCategory,
                )?.name ?? selectedCategory}
              </strong>
            </p>

            <Link
              href="/crowdfunding"
              className="shrink-0 text-[13px] font-bold text-[#4b2185] hover:text-purple-900 sm:text-sm"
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
                className="mt-5 inline-flex rounded-xl bg-[#4b2185] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7138a8]"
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
              referenceDate={exploreData?.date ?? null}
            />
          ))}
      </div>
    </main>
  );
}
