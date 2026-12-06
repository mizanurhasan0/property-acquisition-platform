import type { AppPathname } from "@/i18n/routing";

export const NAV_ITEMS: ReadonlyArray<{
  href: AppPathname;
  key: "about" | "howItWorks" | "sellProperty" | "contact";
}> = [
  { href: "/about", key: "about" },
  { href: "/how-it-works", key: "howItWorks" },
  { href: "/sell-property", key: "sellProperty" },
  { href: "/contact", key: "contact" },
];
