// =====================================================================
// THE HOMEPAGE. In Next.js, the file src/app/page.tsx is the "/" route.
// Its default export is the component shown at that URL.
//
// These are SERVER COMPONENTS: they run on the server (Vercel), not in
// the visitor's browser. The browser only receives the finished HTML.
// (LocationButton is the exception: it's a Client Component.)
// =====================================================================

import { Suspense } from "react";
import EarthquakeCard from "@/components/EarthquakeCard";
import LocationButton from "@/components/LocationButton";
import PlaceSearch from "@/components/PlaceSearch";
import { findPlace } from "@/lib/geocode";
import { getNearbyEarthquakes, type Earthquake } from "@/lib/earthquakes";

const KATHMANDU = { lat: 27.7, lon: 85.3 };

// SEARCH PARAMS = the part of the URL after "?".
// For /?lat=26.8&lon=87.3 we get { lat: "26.8", lon: "87.3" }.
// Next.js hands them to us as a Promise, so we `await` them.
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

// NEVER TRUST INPUT. Anyone can type /?lat=banana into the address bar.
// Turn the text into a number and check it's a real coordinate;
// otherwise return null so we fall back to Kathmandu.
function parseCoordinate(value: unknown, limit: number): number | null {
  if (typeof value !== "string") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || Math.abs(n) > limit) return null;
  return n;
}

// Where should we measure "nearby" from?
type Origin = {
  lat: number;
  lon: number;
  heading: string; // shown above the list, e.g. "Near Dharān, Koshi"
  label: string;   // shown on each card, e.g. "… km from Dharān"
};

// Decide the origin from the URL. Priority:
//   1. ?place=Dharan     (typed in the search box)
//   2. ?lat=..&lon=..    (from the "Use my location" button)
//   3. nothing           → Kathmandu
// Returns a STRING instead when we should show a message to the user.
async function resolveOrigin(params: Awaited<SearchParams>): Promise<Origin | string> {
  const place = typeof params.place === "string" ? params.place.trim() : "";
  if (place !== "") {
    try {
      const found = await findPlace(place);
      if (found === null) {
        return `We couldn't find "${place}" in Nepal. Try a nearby town or check the spelling.`;
      }
      return { lat: found.lat, lon: found.lon, heading: `Near ${found.label}`, label: found.label.split(",")[0] };
    } catch {
      return "Place search isn't working right now. Please try again later.";
    }
  }

  const lat = parseCoordinate(params.lat, 90);
  const lon = parseCoordinate(params.lon, 180);
  // `!== null` because 0 is a valid coordinate but counts as "false".
  if (lat !== null && lon !== null) {
    return { lat, lon, heading: "Near your location", label: "you" };
  }

  return { ...KATHMANDU, heading: "Near Kathmandu", label: "Kathmandu" };
}

async function EarthquakeList({ searchParams }: { searchParams: SearchParams }) {
  const origin = await resolveOrigin(await searchParams);
  if (typeof origin === "string") {
    return <p className="text-red-600">{origin}</p>;
  }

  // Only the risky part (the network call) goes inside `try`.
  // `let` (not `const`) because we assign it inside the try block.
  let quakes: Earthquake[];
  try {
    quakes = await getNearbyEarthquakes(origin.lat, origin.lon);
  } catch {
    return <p className="text-red-600">Couldn&apos;t load earthquakes right now. Please try again later.</p>;
  }
  const originLabel = origin.label;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">{origin.heading}</h2>
      {quakes.length === 0 ? (
        <p>No earthquakes of magnitude 4+ nearby in the last 30 days. 🎉</p>
      ) : (
        // .map turns each Earthquake into an <EarthquakeCard>.
        // `key` tells React which item is which. Use a unique, stable id.
        <ul className="flex flex-col gap-3">
          {quakes.map((quake) => (
            <EarthquakeCard key={quake.id} quake={quake} originLabel={originLabel} />
          ))}
        </ul>
      )}
    </section>
  );
}

// The page itself does NOT await searchParams. Reading the URL can only
// happen when a request arrives, so that waiting must sit inside
// <Suspense>. That way the header + button still show up instantly.
export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold">Nepal Disaster Alert</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Recent earthquakes (magnitude 4+) within 500 km, from USGS.
        </p>
        {/* Side by side on wider screens, stacked on phones (`sm:` = "from small screens up") */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <LocationButton />
          <span className="text-sm text-zinc-500 sm:pt-2">or</span>
          <div className="flex-1">
            <PlaceSearch />
          </div>
        </div>
      </header>

      <Suspense fallback={<p>Loading earthquakes…</p>}>
        <EarthquakeList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
