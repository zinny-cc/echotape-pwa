import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MeowTape — English Shadowing Studio",
    short_name: "MeowTape",
    description:
      "清爽復古風格的英文跟讀 PWA：真實影音雙語字幕、點字翻譯、逐句錄音對比與 CC狗窩（Verdi＆牛肝菌）。",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F3EB",
    theme_color: "#F6F3EB",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
