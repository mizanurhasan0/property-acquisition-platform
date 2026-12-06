import { promises as fs } from "node:fs";
import path from "node:path";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

type Messages = Record<string, unknown>;

/** Merge every <locale>/*.json file into one object keyed by file name. */
async function loadMessages(locale: string): Promise<Messages> {
  const dir = path.join(process.cwd(), "src", "messages", locale);
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
  const entries = await Promise.all(
    files.map(async (file) => {
      const raw = await fs.readFile(path.join(dir, file), "utf8");
      return [file.replace(/\.json$/, ""), JSON.parse(raw) as unknown] as const;
    }),
  );
  return Object.fromEntries(entries);
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return { locale, messages: await loadMessages(locale) };
});
