import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Huurbaken",
    short_name: "Huurbaken",
    description: "Directe aankoop van verhuurde woningen in Duitsland",
    start_url: "/",
    display: "browser",
    background_color: "#f7ece0",
    theme_color: "#f7ece0",
    lang: "nl",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
