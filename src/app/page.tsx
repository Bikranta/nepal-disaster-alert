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
import PlacePicker from "@/components/PlacePicker";
import { getPlace, searchPlaces, type Place } from "@/lib/geocode";
import { getNearbyEarthquakes, type Earthquake } from "@/lib/earthquakes";
import WeatherForecast from "@/components/WeatherForecast";
import QuakeMapLoader from "@/components/QuakeMapLoader";
import { getForecast, type DayForecast } from "@/lib/weather";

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
  heading: string; // shown above the list, e.g. "Near Bandipur"
  subheading?: string; // optional, e.g. "Tanahun District, Gandaki Pradesh"
  label: string;   // shown on each card, e.g. "… km from Bandipur"
};

// DISCRIMINATED UNION: "one of these three shapes". The `kind` field
// tells them apart. After checking `result.kind === "choose"`,
// TypeScript KNOWS `result.places` exists. Interviewers love this pattern.
type Resolved =
  | { kind: "origin"; origin: Origin }
  | { kind: "message"; text: string }
  | { kind: "choose"; query: string; places: Place[] };

const fromPlace = (place: Place): Resolved => ({
  kind: "origin",
  origin: { lat: place.lat, lon: place.lon, heading: `Near ${place.name}`, subheading: place.details, label: place.name },
});

// Decide what to show from the URL. Priority:
//   1. ?placeId=1283680  (picked from the "Did you mean…?" list)
//   2. ?place=Bandipur   (typed in the search box)
//   3. ?lat=..&lon=..    (from the "Use my location" button)
//   4. nothing           → Kathmandu
async function resolveOrigin(params: Awaited<SearchParams>): Promise<Resolved> {
  const placeId = params.placeId;
  // A regular expression check: only digits, 1 to 12 of them.
  if (typeof placeId === "string" && /^\d{1,12}$/.test(placeId)) {
    try {
      const place = await getPlace(Number(placeId));
      if (place === null) {
        return { kind: "message", text: "That place link isn't valid. Try searching by name instead." };
      }
      return fromPlace(place);
    } catch {
      return { kind: "message", text: "Place search isn't working right now. Please try again later." };
    }
  }

  const query = typeof params.place === "string" ? params.place.trim() : "";
  if (query !== "") {
    let places: Place[];
    try {
      places = await searchPlaces(query);
    } catch {
      return { kind: "message", text: "Place search isn't working right now. Please try again later." };
    }
    if (places.length === 0) {
      return { kind: "message", text: `We couldn't find "${query}" in Nepal. Try a nearby town or check the spelling.` };
    }
    // Prefer EXACT name matches: "Dharan" should mean Dharan, not
    // Dharane or Dharandi. If nothing matches exactly (e.g. someone typed
    // just "Dhar"), fall back to every near match.
    const exact = places.filter((p) => p.name.toLowerCase() === query.toLowerCase());
    const candidates = exact.length > 0 ? exact : places;

    if (candidates.length === 1) return fromPlace(candidates[0]); // no doubt about which one
    return { kind: "choose", query, places: candidates };
  }

  const lat = parseCoordinate(params.lat, 90);
  const lon = parseCoordinate(params.lon, 180);
  // `!== null` because 0 is a valid coordinate but counts as "false".
  if (lat !== null && lon !== null) {
    return { kind: "origin", origin: { lat, lon, heading: "Near your location", label: "you" } };
  }

  return { kind: "origin", origin: { ...KATHMANDU, heading: "Near Kathmandu", label: "Kathmandu" } };
}

// STEP 1: work out WHERE, once. Then hand the origin to each section.
async function LocationResults({ searchParams }: { searchParams: SearchParams }) {
  const result = await resolveOrigin(await searchParams);
  if (result.kind === "message") {
    return <p className="text-red-600">{result.text}</p>;
  }
  if (result.kind === "choose") {
    return <PlacePicker query={result.query} places={result.places} />;
  }
  const origin = result.origin; // TypeScript knows kind === "origin" here

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="text-2xl font-semibold">{origin.heading}</h2>
        {origin.subheading && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{origin.subheading}</p>
        )}
      </div>

      {/* STEP 2: two independent sections. Sibling components start
          fetching at the SAME TIME (in parallel), and each has its own
          <Suspense>, so a slow earthquake feed doesn't hold up the
          weather, and vice versa. */}
      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-medium">3-day weather</h3>
        <Suspense fallback={<p>Loading weather…</p>}>
          <WeatherSection origin={origin} />
        </Suspense>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-medium">Recent earthquakes (magnitude 4+, within 500 km)</h3>
        <Suspense fallback={<p>Loading earthquakes…</p>}>
          <EarthquakeList origin={origin} />
        </Suspense>
      </section>
    </div>
  );
}

async function WeatherSection({ origin }: { origin: Origin }) {
  let days: DayForecast[];
  try {
    days = await getForecast(origin.lat, origin.lon);
  } catch {
    return <p className="text-red-600">Couldn&apos;t load the weather right now. Please try again later.</p>;
  }
  return <WeatherForecast days={days} />;
}

async function EarthquakeList({ origin }: { origin: Origin }) {
  // Only the risky part (the network call) goes inside `try`.
  // `let` (not `const`) because we assign it inside the try block.
  let quakes: Earthquake[];
  try {
    quakes = await getNearbyEarthquakes(origin.lat, origin.lon);
  } catch {
    return <p className="text-red-600">Couldn&apos;t load earthquakes right now. Please try again later.</p>;
  }

  // A Server Component passing data DOWN to a Client Component (the map)
  // as props. The data travels to the browser, so it must be plain data:
  // strings, numbers, arrays, objects. (Not functions!)
  return (
    <div className="flex flex-col gap-3">
      <QuakeMapLoader center={origin} centerLabel={origin.label} quakes={quakes} />
      {quakes.length === 0 ? (
        <p>No earthquakes of magnitude 4+ nearby in the last 30 days. 🎉</p>
      ) : (
        // .map turns each Earthquake into an <EarthquakeCard>.
        // `key` tells React which item is which. Use a unique, stable id.
        <ul className="flex flex-col gap-3">
          {quakes.map((quake) => (
            <EarthquakeCard key={quake.id} quake={quake} originLabel={origin.label} />
          ))}
        </ul>
      )}
    </div>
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
          Earthquakes (USGS) and weather (Open-Meteo) for any place in Nepal.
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

      <Suspense fallback={<p>Loading…</p>}>
        <LocationResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
