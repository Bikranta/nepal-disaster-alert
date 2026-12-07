// =====================================================================
// A FORM that puts the typed place into the URL: /?place=Dharan
//
// Notice: no "use client" and no useState here! A form that just changes
// the URL is plain HTML, and HTML forms have worked without JavaScript
// since the 1990s. Next.js's <Form> adds a speed-up on top (no full page
// reload), but the form would still work even if JavaScript failed.
// That idea is called PROGRESSIVE ENHANCEMENT.
// =====================================================================

import Form from "next/form";

export default function PlaceSearch() {
  return (
    // action="/" = go to the homepage; each input's `name` becomes a
    // URL parameter. So name="place" + typing "Dharan" → /?place=Dharan
    <Form action="/" className="flex gap-2">
      <input
        name="place"
        type="text"
        required // browser won't submit an empty box
        maxLength={100}
        placeholder="Your village or town, e.g. Dharan"
        aria-label="Place in Nepal" // read aloud by screen readers
        className="min-w-0 flex-1 rounded-full border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      <button
        type="submit"
        className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      >
        Search
      </button>
    </Form>
  );
}
