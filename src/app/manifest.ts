import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "LockIn — Set goals. Build routines. Stay accountable.",
    short_name: "LockIn",
    description:
      "LockIn connects your goals to milestones, daily tasks, and repeatable habits so you always know what to do next.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#F6F3FC",
    theme_color: "#F6F3FC",
    lang: "en",
    dir: "ltr",
    categories: ["productivity", "lifestyle"],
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
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Today",
        short_name: "Today",
        description: "See what deserves your attention today",
        url: "/dashboard",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Tasks",
        short_name: "Tasks",
        description: "Your task list",
        url: "/tasks",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Goals",
        short_name: "Goals",
        description: "Your goals and milestones",
        url: "/goals",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}