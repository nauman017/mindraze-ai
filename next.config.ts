import { existsSync, readdirSync, statSync } from "node:fs";
import type { NextConfig } from "next";
import { solutionDocument } from "./src/lib/solution-documents";

// Trace one copy per worksheet so the deployed routes do not bundle the originals twice.
const omittedWorksheetFiles: string[] = [];
const worksheetFiles = ["./Solutions/Mathematics 9th", "./Solutions/Mathematics 10th"].flatMap((directory) => {
  const relativePaths = new Map<string, string>();
  for (const folder of [directory, directory + "/Edited"]) {
    if (!existsSync(folder)) continue;
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = folder + "/" + entry.name;
      if (!entry.isFile() || !entry.name.endsWith(".pdf")) continue;
      if (!solutionDocument(entry.name) || !statSync(path).size) {
        omittedWorksheetFiles.push(path);
        continue;
      }
      const original = relativePaths.get(entry.name);
      if (original) omittedWorksheetFiles.push(original);
      relativePaths.set(entry.name, path);
    }
  }
  return [...relativePaths.values()];
});

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }, {
      source: "/solutions/files/:file",
      headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" }],
    }];
  },
  outputFileTracingIncludes: {
    "/solutions": worksheetFiles,
    "/solutions/files/**": worksheetFiles,
    "/courses/mathematics": worksheetFiles,
  },
  outputFileTracingExcludes: {
    "/solutions": omittedWorksheetFiles,
    "/solutions/files/**": omittedWorksheetFiles,
    "/courses/mathematics": omittedWorksheetFiles,
  },
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["@napi-rs/canvas", "pdfjs-dist"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
