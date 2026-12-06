import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";

export const alt = "Huurbaken";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** 1200x630 social preview, generated statically per locale at build time. */
export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "home" });
  const lines = t.raw("hero.lines") as string[];
  const tagline = (await getTranslations({ locale, namespace: "common" }))("brand.tagline");
  const [font, logo] = await Promise.all([
    readFile(path.join(process.cwd(), "src/lib/og/cormorant-garamond-500.woff")),
    readFile(path.join(process.cwd(), "public/brand/logo-dark.svg"), "utf8"),
  ]);
  const logoSrc = `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#f7ece0",
        color: "#3a2418",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          width: 760,
        }}
      >
        <img src={logoSrc} width={214} height={48} alt="" />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontFamily: "Cormorant",
            fontSize: 104,
            lineHeight: 1,
            letterSpacing: -2,
          }}
        >
          {lines.map((l, i) => (
            <span key={l} style={{ color: i === lines.length - 1 ? "#b8512f" : "#3a2418" }}>
              {l}
            </span>
          ))}
        </div>
        <div style={{ fontFamily: "Cormorant", fontSize: 30, color: "#85634f" }}>{tagline}</div>
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 70,
          bottom: 0,
          width: 300,
          height: 520,
          background: "#b8512f",
          borderRadius: "150px 150px 0 0",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 120,
          bottom: 0,
          width: 200,
          height: 420,
          background: "#efdcc6",
          borderRadius: "100px 100px 0 0",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 170,
          bottom: 0,
          width: 100,
          height: 320,
          background: "#3a2418",
          borderRadius: "50px 50px 0 0",
        }}
      />
    </div>,
    { ...size, fonts: [{ name: "Cormorant", data: font, weight: 500, style: "normal" }] },
  );
}
