// =====================================================================
// LESSON 2: Fetching live data (async, fetch, JSON, array methods)
// Run this file with:   node learning/02-fetch.ts
//
// Goal: get REAL recent earthquakes near Kathmandu from USGS, turn them
// into our own Earthquake shape, sort by distance, and print them.
// That is the core of our app's "Disasters near me" feature.
// =====================================================================


// ---------------------------------------------------------------------
// 1. OUR shape vs. THEIR shape
// ---------------------------------------------------------------------
// USGS sends data in ITS format (big, nested, lots of fields we don't need).
// Our app uses OUR format (small, simple). Converting between the two is
// called MAPPING or TRANSFORMING data. Real apps do this constantly.

type Earthquake = {
  place: string;
  magnitude: number;
  distanceKm: number;
  time: Date;           // `Date` is a built-in type for dates and times
};

// Only the parts of the USGS response we care about.
// (Compare with the JSON you saw in your browser: features → properties → mag)
type UsgsResponse = {
  features: {
    properties: { mag: number; place: string; time: number };
    geometry: { coordinates: number[] };   // [longitude, latitude, depth]
  }[];
};


// ---------------------------------------------------------------------
// 2. ARROW FUNCTIONS: a shorter way to write a function
// ---------------------------------------------------------------------
// These two are the same:
//     function double(x: number): number { return x * 2; }
//     const double = (x: number): number => x * 2;
// You'll see the arrow `=>` style everywhere in modern code.

const roundTo1Decimal = (n: number): number => Math.round(n * 10) / 10;


// ---------------------------------------------------------------------
// 3. A HELPER: distance between two points on Earth
// ---------------------------------------------------------------------
// You do NOT need to understand the math (it's called the Haversine formula).
// What matters: input = two locations, output = kilometres between them.
// Treating code as a "black box" with clear inputs/outputs is a key skill.

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}


// ---------------------------------------------------------------------
// 4. ASYNC / AWAIT: waiting for slow things without freezing
// ---------------------------------------------------------------------
// Asking another server for data takes time (maybe 200 ms, maybe 5 s).
// Code that WAITS for something like that is ASYNCHRONOUS ("async").
//
//  - `fetch(url)` sends an HTTP request. It doesn't return the data
//    right away. It returns a PROMISE: an IOU that says "the answer
//    will arrive later."
//  - `await` means "pause THIS function until the promise is fulfilled."
//  - You can only use `await` inside a function marked `async`.
//
// While this function is paused, the program can do other work.
// That's why a website doesn't freeze while it loads data.

async function getNearbyEarthquakes(userLat: number, userLon: number): Promise<Earthquake[]> {
  const url =
    "https://earthquake.usgs.gov/fdsnws/event/1/query" +
    `?format=geojson&latitude=${userLat}&longitude=${userLon}` +
    "&maxradiuskm=500&minmagnitude=4&limit=20";

  const response = await fetch(url);   // ⏳ wait for the server to answer

  // HTTP STATUS CODES: every response has a number saying how it went.
  //   200 = OK.   404 = not found.   403 = forbidden (remember ReliefWeb?)
  //   500 = the server broke.
  // `response.ok` is true for any 2xx code.
  if (!response.ok) {                  // `!` means NOT
    throw new Error(`USGS request failed with status ${response.status}`);
  }

  // The body arrives as text. `.json()` converts JSON text into objects.
  // Also slow → also needs `await`.
  const data = (await response.json()) as UsgsResponse;


  // -------------------------------------------------------------------
  // 5. ARRAY METHODS: map, filter, sort
  // -------------------------------------------------------------------
  // .map(fn)    → a NEW array where each item is transformed by fn
  // .filter(fn) → a NEW array with only items where fn returns true
  // .sort(fn)   → reorders the array; fn compares two items (a, b):
  //               a negative result means "a goes first"

  const quakes: Earthquake[] = data.features.map((feature) => {
    const [lon, lat] = feature.geometry.coordinates;   // "destructuring": unpack an array into variables
    return {
      place: feature.properties.place,
      magnitude: feature.properties.mag,
      distanceKm: Math.round(distanceKm(userLat, userLon, lat, lon)),
      time: new Date(feature.properties.time),
    };
  });

  return quakes.sort((a, b) => a.distanceKm - b.distanceKm);  // closest first
}


// ---------------------------------------------------------------------
// 6. TRY / CATCH: handling errors gracefully
// ---------------------------------------------------------------------
// Networks fail: Wi-Fi drops, servers go down. If an error is "thrown"
// inside `try { }`, the program jumps to `catch { }` instead of crashing.
// In our app, this is where we'd show "Couldn't load earthquakes, try again"
// instead of a blank screen.

async function main() {
  const DHARAN = { lat: 26.8, lon: 87.3 };

  try {
    const quakes = await getNearbyEarthquakes(DHARAN.lat, DHARAN.lon);

    // EDGE CASE from Lesson 1's notes: zero results must not break anything.
    if (quakes.length === 0) {
      console.log("No recent earthquakes nearby. 🎉");
      return;
    }

    const strongQuakes = quakes.filter((q) => q.magnitude >= 5);
    console.log(`Found ${strongQuakes.length} earthquakes with magnitude 5 or higher\n`);

    for (const q of strongQuakes) {
      const date = q.time.toISOString().slice(0, 10);   // "2026-11-24"
      console.log(`${date}  M${roundTo1Decimal(q.magnitude)}  ${q.distanceKm} km  ${q.place}`);
    }
  } catch (error) {
    console.log("Something went wrong:", error);
  }
}

main();


// =====================================================================
// 🧑‍💻 EXERCISES
//
// 1. Change KATHMANDU to your family's town or another city in Nepal.
//    (Search "<city> latitude longitude" to find its coordinates.)
//    How does the list change?
//
// 2. Use .filter to print ONLY earthquakes with magnitude 5 or higher.
//    Hint: look at how `nearYou` is created.
//
// 3. Break it on purpose: add a typo to the URL (e.g. "querrry").
//    Run it. Which status code do you get, and which part of the code
//    printed the message?
// =====================================================================
