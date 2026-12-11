/** Lets the site be added to the home screen and open like an app. */
export function GET() {
  return Response.json(
    {
      name: "biz",
      short_name: "biz",
      start_url: "/biz",
      scope: "/biz",
      display: "standalone",
      background_color: "#fbf5ef",
      theme_color: "#fbf5ef",
      icons: [
        { src: "/biz/icon", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/biz/apple-icon", sizes: "180x180", type: "image/png" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
