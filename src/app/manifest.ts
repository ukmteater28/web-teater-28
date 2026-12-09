import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UKM Teater 28 Universitas Siliwangi",
    short_name: "Teater 28",
    description:
      "Website resmi, arsip dokumentasi pementasan, Bank Naskah, dan pemesanan tiket UKM Teater 28 Universitas Siliwangi.",
    start_url: "/",
    display: "standalone",
    background_color: "#0C0A09",
    theme_color: "#0C0A09",
    lang: "id",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/images/logo-teater28.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
