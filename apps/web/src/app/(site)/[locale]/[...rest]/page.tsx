import { notFound } from "next/navigation";

/** Catch-all so unknown URLs inside a locale render the localized, themed 404 page (not-found.tsx). */
export default function CatchAllPage() {
  notFound();
}
