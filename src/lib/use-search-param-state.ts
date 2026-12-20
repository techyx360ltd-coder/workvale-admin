"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

/**
 * Local search-box state seeded from `?q=`. It re-seeds whenever the URL value
 * changes, so a top-bar search result opened on the same page still applies.
 */
export function useSearchParamState(key = "q") {
  const param = useSearchParams().get(key) ?? "";
  const [value, setValue] = useState(param);
  const [seenParam, setSeenParam] = useState(param);
  if (param !== seenParam) {
    setSeenParam(param);
    setValue(param);
  }
  return [value, setValue] as const;
}
