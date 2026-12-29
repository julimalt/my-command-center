import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jules HQ — Your Personal Headquarters",
    short_name: "Jules HQ",
    description: "Your personal and professional space, all in one orbit.",
    start_url: "/",
    display: "standalone",
    background_color: "#512b36",
    theme_color: "#512b36",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
