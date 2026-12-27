import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wanyus FinApp",
    short_name: "Wanyus",
    description: "Give every shilling a job.",
    start_url: "/",
    // Android hides the status and navigation bars too; iOS treats this as standalone (no browser controls).
    display: "fullscreen",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
    // The mark sits inside the maskable safe zone, so one file serves both purposes.
    icons: [192, 512].flatMap((s) =>
      (["any", "maskable"] as const).map((purpose) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose })),
    ),
  };
}
