import type { NextConfig } from "next";

// Demo-branch config: static export for GitHub Pages.
// The production config on `main` is a normal SSR Next.js app (Vercel/Render);
// this branch exists only to publish a no-signup live demo. Detection is
// fully client-side; the /api/* routes do not exist in the static export,
// so session history falls back to on-device localStorage (see dashboard).
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/edgeml-drive-system",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
