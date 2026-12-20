"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiArrowRight,
  FiBriefcase,
  FiChevronDown,
  FiMapPin,
  FiSearch,
  FiTrendingUp,
} from "react-icons/fi";
import ProCrestBadge from "../../ProCrestBadge";

const API_BASE_URL = "https://api.tippified.com";
const PAGE_SIZE = 12;
const STORAGE_KEY = "tippified-organisation-directory";

interface Organisation {
  name: string;
  slug: string;
  logo_url: string | null;
  cover_image_url: string | null;
  has_verified_badge: boolean;
  created_at: string;
  lifetime_total_raised: string;
  number_of_campaigns: number;
  city: string;
  country: string;
}

interface DirectoryResponse {
  success: boolean;
  total_organisations: number;
  total_pages: number;
  current_page: number;
  page_size: number;
  has_next: boolean;
  has_previous: boolean;
  organisations: Organisation[];
}

interface SavedDirectoryState {
  search: string;
  page: number;
  scrollY: number;
}

function formatAmount(amount: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) return "₦0";

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatMemberDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Member";

  return `Member since ${new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(parsedDate)}`;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function OrganisationCard({
  organisation,
  index,
}: {
  organisation: Organisation;
  index: number;
}) {
  const location = [organisation.city, organisation.country]
    .filter(Boolean)
    .join(", ");

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.035, 0.2) }}
      className="h-full"
    >
      <Link
        href={`/organisations/${organisation.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-purple-100/80 bg-white shadow-[0_4px_20px_rgba(45,24,75,0.035)] transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:shadow-[0_15px_35px_rgba(65,35,110,0.10)]"
      >
        {/* Cover image */}
        <div className="relative h-36 shrink-0  bg-linear-to-br from-[#5426a8] via-[#7144b5] to-[#b9a0df] sm:h-40">
          <div className="absolute inset-0 overflow-hidden">
            {organisation.cover_image_url && (
              <Image
                src={organisation.cover_image_url}
                alt={`${organisation.name} cover image`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
            )}

            <div className="absolute inset-0 bg-linear-to-t from-[#211139]/35 via-transparent to-white/5" />
          </div>
          <div className="absolute right-4 top-4">
            {organisation.has_verified_badge && <ProCrestBadge />}
          </div>

          {/* Organisation logo */}
          <div className="absolute bottom-0 left-5 z-20 translate-y-1/2">
            <div className="flex h-16.5 w-16.5 items-center justify-center overflow-hidden rounded-[19px] border-[3px] border-white bg-white shadow-[0_5px_18px_rgba(30,15,50,0.14)] sm:h-18 sm:w-18">
              {organisation.logo_url ? (
                <Image
                  src={organisation.logo_url}
                  alt={`${organisation.name} logo`}
                  width={144}
                  height={144}
                  sizes="72px"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-[Bricolage_Grotesque] text-xl font-bold text-[#5426a8]">
                  {getInitials(organisation.name)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Card content */}
        <div className="flex flex-1 flex-col px-5 pb-5 pt-11">
          <div className="flex-1">
            <h2 className="line-clamp-2 font-[Bricolage_Grotesque] text-[17px] font-bold leading-snug text-zinc-900 transition group-hover:text-[#5426a8]">
              {organisation.name}
            </h2>

            <p className="mt-2 text-[11px] text-zinc-400">
              {formatMemberDate(organisation.created_at)}
            </p>

            {location && (
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-zinc-500">
                <FiMapPin size={13} className="shrink-0 text-[#8b69bd]" />
                <span className="truncate">{location}</span>
              </div>
            )}
          </div>

          <div className="my-5 h-px bg-zinc-100" />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] font-medium text-zinc-400">
                All-time raised
              </p>
              <p className="mt-1.5 truncate font-[Bricolage_Grotesque] text-[17px] font-bold text-[#5426a8]">
                {formatAmount(organisation.lifetime_total_raised)}
              </p>
            </div>

            <div className="border-l border-zinc-100 pl-4">
              <p className="text-[10px] font-medium text-zinc-400">Campaigns</p>
              <p className="mt-1.5 font-[Bricolage_Grotesque] text-[17px] font-bold text-zinc-800">
                {organisation.number_of_campaigns}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
            <span className="text-[11px] font-bold text-[#5426a8]">
              View organisation
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-50 text-[#5426a8] transition group-hover:bg-[#5426a8] group-hover:text-white">
              <FiArrowRight size={15} />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function OrganisationSkeleton() {
  return (
    <div className="overflow-hidden rounded-[22px] border border-purple-100/70 bg-white">
      <div className="h-36 animate-pulse bg-purple-100/70 sm:h-40" />
      <div className="space-y-4 px-5 pb-5 pt-11">
        <div className="h-5 w-3/4 animate-pulse rounded bg-zinc-100" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
        <div className="my-5 h-px bg-zinc-100" />
        <div className="grid grid-cols-2 gap-4">
          <div className="h-10 animate-pulse rounded bg-zinc-100" />
          <div className="h-10 animate-pulse rounded bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}

export default function OrganisationDirectoryPage() {
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [totalOrganisations, setTotalOrganisations] = useState(0);

  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);
  const requestControllerRef = useRef<AbortController | null>(null);

  const restoreTargetPageRef = useRef(1);
  const restoreScrollYRef = useRef(0);
  const restoringRef = useRef(false);
  const hydratedRef = useRef(false);

  // Restore search and directory position when returning from an organisation.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved) as SavedDirectoryState;

        if (typeof parsed.search === "string") {
          setSearch(parsed.search);
          setDebouncedSearch(parsed.search);
        }

        if (Number.isFinite(parsed.page) && parsed.page > 1) {
          restoreTargetPageRef.current = parsed.page;
          restoringRef.current = true;
        }

        if (Number.isFinite(parsed.scrollY)) {
          restoreScrollYRef.current = parsed.scrollY;
        }
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }

    hydratedRef.current = true;
    setLoading(true);
  }, []);

  // Debounce database search.
  useEffect(() => {
    if (!hydratedRef.current) return;

    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [search]);

  // Fetch the first page, or rebuild the previously visited pages.
  useEffect(() => {
    if (!hydratedRef.current) return;

    const controller = new AbortController();
    requestControllerRef.current?.abort();
    requestControllerRef.current = controller;

    const targetPage = restoringRef.current ? restoreTargetPageRef.current : 1;

    async function fetchDirectory() {
      setLoading(true);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      setError("");
      setOrganisations([]);
      setPage(1);
      setHasNext(false);

      const collected: Organisation[] = [];

      try {
        let lastResponse: DirectoryResponse | null = null;

        for (let currentPage = 1; currentPage <= targetPage; currentPage += 1) {
          const params = new URLSearchParams({
            page: String(currentPage),
            page_size: String(PAGE_SIZE),
          });

          if (debouncedSearch) {
            params.set("search", debouncedSearch);
          }

          const response = await fetch(
            `${API_BASE_URL}/api/crowdfunding/organisations/?${params.toString()}`,
            {
              signal: controller.signal,
              headers: { Accept: "application/json" },
            },
          );

          const data = (await response.json()) as DirectoryResponse;

          if (!response.ok || !data.success) {
            throw new Error(
              "We couldn't load the organisations. Please try again.",
            );
          }

          collected.push(...data.organisations);
          lastResponse = data;

          setOrganisations([...collected]);
          setPage(data.current_page);
          setTotalOrganisations(data.total_organisations);
          setHasNext(data.has_next);

          if (!data.has_next) break;
        }

        if (lastResponse) {
          setTotalOrganisations(lastResponse.total_organisations);
          setPage(lastResponse.current_page);
          setHasNext(lastResponse.has_next);
        }

        if (restoringRef.current) {
          restoringRef.current = false;
          window.setTimeout(() => {
            window.scrollTo({
              top: restoreScrollYRef.current,
              behavior: "instant",
            });
          }, 100);
        }
      } catch (fetchError) {
        if (fetchError instanceof Error && fetchError.name === "AbortError") {
          return;
        }

        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Something went wrong. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchDirectory();

    return () => controller.abort();
  }, [debouncedSearch]);

  // Load the next page.
  const loadMore = useCallback(async () => {
    if (loading || loadingMoreRef.current || !hasNext) return;

    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError("");

    const nextPage = page + 1;
    const params = new URLSearchParams({
      page: String(nextPage),
      page_size: String(PAGE_SIZE),
    });

    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/crowdfunding/organisations/?${params.toString()}`,
        { headers: { Accept: "application/json" } },
      );

      const data = (await response.json()) as DirectoryResponse;

      if (!response.ok || !data.success) {
        throw new Error("We couldn't load more organisations.");
      }

      setOrganisations((previous) => {
        const existingSlugs = new Set(previous.map((item) => item.slug));
        return [
          ...previous,
          ...data.organisations.filter((item) => !existingSlugs.has(item.slug)),
        ];
      });

      setPage(data.current_page);
      setHasNext(data.has_next);
      setTotalOrganisations(data.total_organisations);
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to load more organisations.",
      );
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [loading, hasNext, page, debouncedSearch]);

  // Infinite scrolling.
  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel || !hasNext || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { rootMargin: "350px" },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [hasNext, loading, loadingMore, loadMore]);

  // Save the search and current page while the visitor scrolls.
  useEffect(() => {
    if (!hydratedRef.current) return;

    const savePosition = () => {
      const state: SavedDirectoryState = {
        search: debouncedSearch,
        page,
        scrollY: window.scrollY,
      };

      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage errors; directory browsing remains functional.
      }
    };

    window.addEventListener("scroll", savePosition, { passive: true });
    window.addEventListener("pagehide", savePosition);

    savePosition();

    return () => {
      savePosition();
      window.removeEventListener("scroll", savePosition);
      window.removeEventListener("pagehide", savePosition);
    };
  }, [debouncedSearch, page]);

  const clearSearch = () => {
    setSearch("");
  };

  return (
    <main className="min-h-screen bg-[#faf9fc] pb-20">
      {/* Header */}
      <section className="relative overflow-hidden bg-linear-to-br from-[#32145f] via-[#4b2185] to-[#6841a6]">
        <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-white/5 blur-2xl" />

        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-10">
          <Link
            href="/crowdfunding"
            className="mb-9 inline-flex items-center gap-2 text-[12px] font-semibold text-purple-200 transition hover:text-white"
          >
            <FiArrowRight className="rotate-180" size={14} />
            Back to Explore
          </Link>

          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.8px] text-purple-100 backdrop-blur-sm">
              <FiBriefcase size={13} />
              The Tippified community
            </div>

            <h1 className="font-[Bricolage_Grotesque] text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[58px]">
              Meet the organisations
              <span className="text-purple-200"> making a difference.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[13px] leading-7 text-purple-100/85 sm:text-[15px]">
              Discover organisations raising funds for meaningful causes.
              Explore their work, see their impact, and find a cause worth
              supporting.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <FiBriefcase size={17} className="text-purple-200" />
                <div>
                  <p className="font-[Bricolage_Grotesque] text-xl font-bold leading-none text-white">
                    {loading && totalOrganisations === 0
                      ? "—"
                      : totalOrganisations.toLocaleString("en-NG")}
                  </p>
                  <p className="mt-1 text-[10px] text-purple-200">
                    Available organisations
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <FiTrendingUp size={17} className="text-purple-200" />
                <div>
                  <p className="text-[12px] font-bold text-white">
                    Real community impact
                  </p>
                  <p className="mt-1 text-[10px] text-purple-200">
                    Discover causes worth supporting
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Directory */}
      <section className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 sm:pt-12 lg:px-10">
        <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#8b69bd]">
              Organisation directory
            </p>
            <h2 className="mt-2 font-[Bricolage_Grotesque] text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
              Discover organisations
            </h2>
            <p className="mt-2 text-[12px] leading-6 text-zinc-500">
              Find an organisation and learn more about the work they do.
            </p>
          </div>

          <p className="shrink-0 text-[11px] font-medium text-zinc-400">
            Showing{" "}
            <span className="font-bold text-zinc-700">
              {organisations.length.toLocaleString("en-NG")}
            </span>
            {totalOrganisations > 0 && (
              <>
                {" "}
                of{" "}
                <span className="font-bold text-zinc-700">
                  {totalOrganisations.toLocaleString("en-NG")}
                </span>
              </>
            )}
          </p>
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-2xl">
            <FiSearch
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b69bd]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search organisations by name..."
              aria-label="Search organisations"
              className="w-full rounded-2xl border border-purple-100 bg-white py-4 pl-12 pr-12 text-base text-zinc-800 shadow-[0_5px_20px_rgba(50,25,80,0.035)] outline-none transition placeholder:text-zinc-400 focus:border-purple-300 focus:ring-4 focus:ring-purple-100/70"
            />

            {search && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-zinc-400 transition hover:bg-purple-50 hover:text-[#5426a8]"
              >
                <FiChevronDown className="rotate-45" size={17} />
              </button>
            )}
          </div>

          <p className="mt-2 text-[10px] text-zinc-400">
            Search by organisation name.
          </p>
        </div>

        {/* Loading state */}
        {loading && organisations.length === 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <OrganisationSkeleton key={index} />
            ))}
          </div>
        )}

        {/* Error state */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-100 bg-red-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p role="alert" className="text-[12px] leading-6 text-red-700">
                {error}
              </p>

              <button
                type="button"
                onClick={() => {
                  if (organisations.length > 0) {
                    void loadMore();
                  } else {
                    setDebouncedSearch((previous) => `${previous} `);
                    setDebouncedSearch(debouncedSearch);
                  }
                }}
                className="shrink-0 rounded-lg bg-red-100 px-4 py-2 text-[11px] font-bold text-red-700 transition hover:bg-red-200"
              >
                Try again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Organisation cards */}
        {organisations.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {organisations.map((organisation, index) => (
              <OrganisationCard
                key={organisation.slug}
                organisation={organisation}
                index={index}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && organisations.length === 0 && !error && (
          <div className="rounded-3x1 border border-purple-100 bg-white px-5 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-[#5426a8]">
              <FiBriefcase size={27} />
            </div>

            <h3 className="mt-5 font-[Bricolage_Grotesque] text-xl font-bold text-zinc-900">
              {debouncedSearch
                ? "No organisations found"
                : "No organisations available yet"}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-[12px] leading-6 text-zinc-500">
              {debouncedSearch
                ? "We couldn't find an organisation matching your search. Try another name."
                : "Organisations will appear here as they join Tippified Crowdfunding."}
            </p>

            {debouncedSearch && (
              <button
                type="button"
                onClick={clearSearch}
                className="mt-6 rounded-xl bg-[#5426a8] px-5 py-3 text-[12px] font-bold text-white transition hover:bg-[#3f1a76]"
              >
                Clear search
              </button>
            )}
          </div>
        )}

        {/* Infinite scroll trigger */}
        <div ref={sentinelRef} className="h-8" />

        {loadingMore && (
          <div className="mt-2 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <OrganisationSkeleton key={`more-${index}`} />
            ))}
          </div>
        )}

        {!loading && !loadingMore && hasNext && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => void loadMore()}
              className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white px-6 py-3 text-[12px] font-bold text-[#5426a8] transition hover:border-purple-400 hover:bg-purple-50"
            >
              Load more organisations
              <FiArrowRight size={15} />
            </button>
          </div>
        )}

        {!loading && !hasNext && organisations.length > 0 && (
          <p className="mt-8 text-center text-[11px] text-zinc-400">
            You&apos;s reached the end of the organisation directory.
          </p>
        )}
      </section>
    </main>
  );
}
