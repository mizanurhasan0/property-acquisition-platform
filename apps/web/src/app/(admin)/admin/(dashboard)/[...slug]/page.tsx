import { notFound } from "next/navigation";

/** Any unknown /admin/* URL renders the admin 404 inside the shell. */
export default function AdminCatchAll() {
  notFound();
}
