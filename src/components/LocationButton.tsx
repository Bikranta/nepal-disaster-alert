// =====================================================================
// OUR FIRST CLIENT COMPONENT.
//
// "use client" (must be the very first line) tells Next.js: send this
// component's code to the BROWSER and run it there. We need that because:
//   1. it reacts to a click (an "event handler"), and
//   2. it uses navigator.geolocation, which only exists in a browser.
// The server can't know where the visitor is; only their device can.
// =====================================================================
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// The button can be in one of these situations. Listing them as a type
// means TypeScript stops us from typo-ing e.g. "loading" by mistake.
type Status = "idle" | "locating" | "error";

export default function LocationButton() {
  // STATE: a value React remembers between re-draws of this component.
  // useState gives back [current value, function to change it].
  // Calling setStatus(...) makes React re-draw the button with the new value.
  const [status, setStatus] = useState<Status>("idle");
  const router = useRouter();

  function handleClick() {
    setStatus("locating");

    // Asks the browser for the location. The browser shows a permission
    // popup. This is async the OLD way: instead of returning a Promise,
    // it takes two CALLBACK functions: one for success, one for failure.
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Round to 1 decimal (~11 km). Precise enough for "nearby",
        // doesn't reveal someone's exact house in the URL, and nearby
        // visitors share the same cache entry on the server.
        const lat = position.coords.latitude.toFixed(1);
        const lon = position.coords.longitude.toFixed(1);

        // Change the URL. The server page reads lat/lon from it.
        router.push(`/?lat=${lat}&lon=${lon}`);
        setStatus("idle");
      },
      () => setStatus("error"), // user said "Block", or location unavailable
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={status === "locating"}
        className="w-fit rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-black dark:hover:bg-zinc-300"
      >
        {status === "locating" ? "Finding you…" : "📍 Use my location"}
      </button>
      {/* `condition && <X/>` = show X only when the condition is true */}
      {status === "error" && (
        <p className="text-sm text-red-600">
          Couldn&apos;t get your location. Check that location access is allowed for this site.
        </p>
      )}
    </div>
  );
}
