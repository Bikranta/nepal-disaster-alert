// =====================================================================
// THE HOMEPAGE. In Next.js, the file src/app/page.tsx is the "/" route.
// Its default export is the component shown at that URL.
//
// These are SERVER COMPONENTS: they run on the server (Vercel), not in
// the visitor's browser. The browser only receives the finished HTML.
// =====================================================================

import { Suspense } from "react";
import EarthquakeCard from "@/components/EarthquakeCard";
import { getNearbyEarthquakes, type Earthquake } from "@/lib/earthquakes";

const KATHMANDU = { lat: 27.7, lon: 85.3 };

// A component can be `async` when it runs on the server. It waits for
// the data, then returns the UI.
async function EarthquakeList() {
  // Only the risky part (the network call) goes inside `try`.
  // `let` (not `const`) because we assign it inside the try block.
  let quakes: Earthquake[];
  try {
    quakes = await getNearbyEarthquakes(KATHMANDU.lat, KATHMANDU.lon);
  } catch {
    return <p className="text-red-600">Couldn&apos;t load earthquakes right now. Please try again later.</p>;
  }

  if (quakes.length === 0) {
    return <p>No earthquakes of magnitude 4+ nearby in the last 30 days. 🎉</p>;
  }

  // .map turns each Earthquake into an <EarthquakeCard>.
  // `key` tells React which item is which. Use a unique, stable id.
  return (
    <ul className="flex flex-col gap-3">
      {quakes.map((quake) => (
        <EarthquakeCard key={quake.id} quake={quake} />
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">Nepal Disaster Alert</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Recent earthquakes (magnitude 4+) within 500 km of Kathmandu, from USGS.
        </p>
      </header>

      {/* SUSPENSE: show the header right away, show the fallback while
          EarthquakeList waits for data, then swap in the real list. */}
      <Suspense fallback={<p>Loading earthquakes…</p>}>
        <EarthquakeList />
      </Suspense>
    </main>
  );
}
