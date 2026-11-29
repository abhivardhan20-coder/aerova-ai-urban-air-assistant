"use client";

import { useEffect, useState } from "react";
import { objectLike } from "@/domain/shared";
import { isLocation } from "@/preferences";
import type { Location } from "./types";

type SearchResult = {
  query: string;
} & (
  | { state: "searching" | "unavailable" }
  | { state: "complete"; locations: Location[] }
);

export function useCitySearch(query: string): SearchResult | null {
  const [result, setResult] = useState<SearchResult | null>(null);

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const debounce = setTimeout(async () => {
      setResult({ query, state: "searching" });
      deadline = setTimeout(() => {
        setResult({ query, state: "unavailable" });
        controller.abort();
      }, 8_000);
      try {
        const response = await fetch(
          "/api/geocode?q=" + encodeURIComponent(query),
          {
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("Online city search failed");
        const payload: unknown = await response.json();
        if (!objectLike(payload) || !Array.isArray(payload.locations))
          throw new Error("Invalid city search response");
        if (!controller.signal.aborted) {
          setResult({
            query,
            state: "complete",
            locations: payload.locations.filter(isLocation),
          });
        }
      } catch {
        if (!controller.signal.aborted)
          setResult({ query, state: "unavailable" });
      } finally {
        clearTimeout(deadline);
      }
    }, 350);
    return () => {
      clearTimeout(debounce);
      clearTimeout(deadline);
      controller.abort();
    };
  }, [query]);

  return result?.query === query ? result : null;
}
