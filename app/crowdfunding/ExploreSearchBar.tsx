"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";

export default function ExploreSearchBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initial = searchParams.get("q") ?? "";

  const [value, setValue] = useState(initial);

  // Keep input in sync when category / back-button changes the URL.
  useEffect(() => {
    setValue(searchParams.get("q") ?? "");
  }, [searchParams]);

  // Debounced URL update — this is the plug-and-play point.
  // Later: backend just reads q from the explore API instead of
  // the page filtering in memory.
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmed = value.trim();

      if (trimmed) params.set("q", trimmed);
      else params.delete("q");

      const next = params.toString();
      const current = searchParams.toString();
      if (next !== current) {
        router.replace(`${pathname}${next ? `?${next}` : ""}`, {
          scroll: false,
        });
      }
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <form
      role="search"
      onSubmit={(e) => e.preventDefault()}
      className="group relative flex h-13 items-center gap-2.5 rounded-full border border-purple-100 bg-white py-1 pl-4 pr-1.5 shadow-[0_8px_30px_rgba(109,40,217,0.08)] transition focus-within:border-purple-300 focus-within:shadow-[0_8px_30px_rgba(109,40,217,0.16)]"
    >
      <FiSearch size={18} className="shrink-0 text-purple-700" />
      <label htmlFor="explore-search" className="sr-only">
        Search campaigns by name
      </label>
      <input
        id="explore-search"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search campaigns by name…"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-zinc-900 outline-none placeholder:font-normal placeholder:text-zinc-400 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Clear search"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700"
        >
          <FiX size={16} />
        </button>
      ) : (
        <span className="hidden shrink-0 rounded-full bg-purple-700 px-3.5 py-2 text-[12px] font-bold text-white sm:block">
          Search
        </span>
      )}
    </form>
  );
}
