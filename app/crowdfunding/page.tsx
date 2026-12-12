import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import CampaignCard from "../components/CampaignCard";
import ExploreSearchBar from "./ExploreSearchBar";

export const metadata: Metadata = {
  title: "Explore Fundraising Campaigns | Tippified",
  description:
    "Discover fundraising campaigns on Tippified. Explore health, education, community and other causes, and support campaigns making a difference.",
  alternates: { canonical: "https://www.tippified.com/crowdfunding" },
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
  organisation: { name: string; slug: string };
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
  filters: { category: string | null };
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
      "Explore more active campaigns curated by verified organisations on behalf of individuals, companies, brands etc.",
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
    if (!response.ok) return null;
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
    if (!response.ok) return [];
    const data: unknown = await response.json();
    if (!Array.isArray(data)) return [];
    return data as CampaignCategory[];
  } catch (error) {
    console.error("Failed to fetch public campaign categories:", error);
    return [];
  }
}

function formatCurrentDate(date: string | null): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(date));
}

/* ---------- Sections ---------- */

function RailSection({
  config,
  campaigns,
  referenceDate,
}: {
  config: SectionConfig;
  campaigns: ExploreCampaign[];
  referenceDate: string | null;
}) {
  if (campaigns.length === 0) return null;
  return (
    <section className="mt-10 sm:mt-12">
      <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-[Bricolage_Grotesque] text-[20px] font-bold tracking-tight text-zinc-950 sm:text-2xl">
              {config.title}
            </h2>
            <span className="rounded-full bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-purple-800">
              {campaigns.length}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-zinc-500 sm:text-sm">
            {config.description}
          </p>
        </div>
        <span className="hidden shrink-0 text-[12px] font-bold text-purple-700 sm:block">
          Swipe →
        </span>
      </div>

      {/* Horizontal rail — card is ~82% of viewport, next card peeks in */}
      <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
        <div className="flex snap-x snap-mandatory gap-3 sm:gap-5">
          {campaigns.slice(0, 10).map((campaign) => (
            <div
              key={campaign.id}
              className="w-[82vw] max-w-85 shrink-0 snap-start sm:w-85"
            >
              <CampaignCard
                campaign={campaign}
                tag={config.tag}
                referenceDate={referenceDate}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function DiscoverSection({
  config,
  campaigns,
  referenceDate,
}: {
  config: SectionConfig;
  campaigns: ExploreCampaign[];
  referenceDate: string | null;
}) {
  if (campaigns.length === 0) return null;
  return (
    <section className="mt-10 sm:mt-12">
      <div className="mb-4 sm:mb-5">
        <div className="flex items-center gap-2">
          <h2 className="font-[Bricolage_Grotesque] text-[20px] font-bold tracking-tight text-zinc-950 sm:text-2xl">
            {config.title}
          </h2>
          <span className="rounded-full bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-purple-800">
            {campaigns.length}
          </span>
        </div>
        <p className="mt-1 max-w-2xl text-[13px] text-zinc-500 sm:text-sm">
          {config.description}
        </p>
      </div>

      {/* Discover: 1 bold card per row */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5">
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

/* ---------- Page ---------- */

export default async function CrowdfundingExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const selectedCategory = params.category?.trim() || null;
  const searchQuery = params.q?.trim().toLowerCase() || "";

  const [exploreData, categories] = await Promise.all([
    getExploreData(selectedCategory),
    getPublicCategories(),
  ]);

  const sections = exploreData?.sections;

  // Frontend-only search by campaign name.
  // PLUG-AND-PLAY: later, pass `q` to getExploreData() and delete this block.
  // The URL param, ExploreSearchBar, and UI stay exactly the same.
  const filterByName = (list: ExploreCampaign[] = []) => {
    if (!searchQuery) return list;
    return list.filter((campaign) =>
      campaign.name.toLowerCase().includes(searchQuery),
    );
  };

  const filteredSections = sections
    ? {
        featured: filterByName(sections.featured),
        urgent: filterByName(sections.urgent),
        critical: filterByName(sections.critical),
        discover: filterByName(sections.discover),
      }
    : undefined;

  const hasCampaigns = SECTIONS.some(
    (section) => (filteredSections?.[section.key]?.length ?? 0) > 0,
  );

  const currentDate = formatCurrentDate(exploreData?.date ?? null);

  return (
    <main className="min-h-screen bg-[#faf9fc]">
      <div className="mx-auto max-w-360 px-4 pb-20 pt-6 sm:px-6 sm:pt-10 lg:px-10">
        <header className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#25104f] via-[#4b2185] to-[#7138a8] px-5 py-8 text-white sm:px-10 sm:py-14">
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

        {/* Categories + Search */}
        <section className="mt-8 sm:mt-10">
          <div className="mb-3 sm:mb-4">
            <h2 className="font-[Bricolage_Grotesque] text-[17px] font-bold text-zinc-900 sm:text-lg">
              Explore by category
            </h2>
            <p className="mt-1 text-[13px] text-zinc-500 sm:text-sm">
              Find campaigns supporting the causes you care about.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/crowdfunding"
              className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold transition sm:px-4 sm:text-sm ${
                !selectedCategory
                  ? "border-[#4b2185] bg-[#4b2185] text-white shadow-[0_8px_20px_rgba(75,33,133,0.25)]"
                  : "border-purple-100 bg-white text-zinc-700 hover:border-purple-300 hover:text-[#4b2185]"
              }`}
            >
              All campaigns
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/crowdfunding?category=${encodeURIComponent(category.slug)}`}
                className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold transition sm:px-4 sm:text-sm ${
                  selectedCategory === category.slug
                    ? "border-[#4b2185] bg-[#4b2185] text-white shadow-[0_8px_20px_rgba(75,33,133,0.25)]"
                    : "border-purple-100 bg-white text-zinc-700 hover:border-purple-300 hover:text-[#4b2185]"
                }`}
              >
                {category.name}
              </Link>
            ))}
          </div>

          {/* Premium search — right after categories */}
          <div className="mt-4">
            <Suspense>
              <ExploreSearchBar />
            </Suspense>
          </div>
        </section>

        {(selectedCategory || searchQuery) && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 sm:mt-8">
            <p className="text-[13px] text-purple-900 sm:text-sm">
              {searchQuery && (
                <>
                  Showing results for <strong>“{params.q?.trim()}”</strong>
                  {selectedCategory ? " in " : ""}
                </>
              )}
              {selectedCategory && (
                <>
                  <strong>
                    {categories.find((c) => c.slug === selectedCategory)
                      ?.name ?? selectedCategory}
                  </strong>
                </>
              )}
              {!searchQuery && !selectedCategory && "Showing campaigns"}
            </p>
            <Link
              href="/crowdfunding"
              className="shrink-0 text-[13px] font-bold text-[#4b2185] sm:text-sm"
            >
              Clear all
            </Link>
          </div>
        )}

        {!exploreData && (
          <div className="mt-12 rounded-2xl border border-purple-100 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-bold text-zinc-900">
              Campaigns are temporarily unavailable
            </h2>
            <p className="mt-2 text-sm text-zinc-500">
              Please try again shortly.
            </p>
          </div>
        )}

        {exploreData && !hasCampaigns && (
          <div className="mt-12 rounded-2xl border border-purple-100 bg-white px-6 py-14 text-center">
            <h2 className="text-xl font-bold text-zinc-900">
              {searchQuery
                ? `No campaigns matching “${params.q?.trim()}”`
                : "No campaigns to display yet"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
              {searchQuery
                ? "Try a different campaign name, or clear your search to see everything."
                : "There are currently no campaigns in this selection. Please check back soon to discover new causes."}
            </p>
            <Link
              href="/crowdfunding"
              className="mt-5 inline-flex rounded-xl bg-[#4b2185] px-5 py-3 text-sm font-semibold text-white"
            >
              Explore all campaigns
            </Link>
          </div>
        )}

        {filteredSections && (
          <>
            <RailSection
              config={SECTIONS[0]}
              campaigns={filteredSections.featured}
              referenceDate={exploreData?.date ?? null}
            />
            <RailSection
              config={SECTIONS[1]}
              campaigns={filteredSections.urgent}
              referenceDate={exploreData?.date ?? null}
            />
            <RailSection
              config={SECTIONS[2]}
              campaigns={filteredSections.critical}
              referenceDate={exploreData?.date ?? null}
            />
            <DiscoverSection
              config={SECTIONS[3]}
              campaigns={filteredSections.discover}
              referenceDate={exploreData?.date ?? null}
            />
          </>
        )}
      </div>
    </main>
  );
}
