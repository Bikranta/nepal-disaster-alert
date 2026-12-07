// =====================================================================
// "DID YOU MEAN…?" When a name matches several places, list them all
// and let the person pick. Each choice is just a LINK to /?placeId=…
//
// No "use client" needed: links are plain HTML. Next.js's <Link> adds
// fast navigation (no full page reload) on top.
// =====================================================================

import Link from "next/link";
import type { Place } from "@/lib/geocode";

type Props = {
  query: string;    // what the person typed
  places: Place[];  // the matches to choose from
};

export default function PlacePicker({ query, places }: Props) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">
        {places.length} places match &ldquo;{query}&rdquo;. Which one did you mean?
      </h2>
      <ul className="flex flex-col gap-2">
        {places.map((place) => (
          <li key={place.id}>
            <Link
              href={`/?placeId=${place.id}`}
              className="flex flex-col rounded-lg border border-zinc-200 p-3 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <span className="font-medium">{place.name}</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">{place.details}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-sm text-zinc-500">Not listed? Try the name of a nearby town.</p>
    </section>
  );
}
