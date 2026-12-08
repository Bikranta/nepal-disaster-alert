// =====================================================================
// LOADS THE MAP IN THE BROWSER ONLY.
//
// `dynamic(..., { ssr: false })` = "don't run QuakeMap on the server at
// all; download and run it only in the browser." The `loading` box shows
// until it's ready. Next.js only allows `ssr: false` inside a Client
// Component, which is why this tiny file exists.
//
// Bonus: Leaflet's code (~150 KB) only downloads when a map is actually
// shown. That's called CODE SPLITTING / LAZY LOADING.
// =====================================================================
"use client";

import dynamic from "next/dynamic";

const QuakeMapLoader = dynamic(() => import("./QuakeMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-80 w-full animate-pulse items-center justify-center rounded-lg bg-zinc-100 text-sm text-zinc-500 dark:bg-zinc-900">
      Loading map…
    </div>
  ),
});

export default QuakeMapLoader;
