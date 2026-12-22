import {readFileSync} from "node:fs";
import {join} from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Load the mark with the stage code even when USB artwork requests are waiting.
  env: {
    NEXT_PUBLIC_KETAMIND_LOGO: "data:image/png;base64," + readFileSync(
      join(process.cwd(), "public/vfx/adaptive-menagerie/logo-sdf.png")
    ).toString("base64"),
  },
  distDir: process.env.WOMP_NEXT_DIST_DIR || ".next",
  outputFileTracingIncludes: { "/*": ["./node_modules/@img/**/*"] },
  outputFileTracingExcludes: { "*": ["./var/**/*", "./work/**/*", "./.git/**/*"] },
};

export default nextConfig;
