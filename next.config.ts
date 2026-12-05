import os from "node:os";
import path from "node:path";
import type { NextConfig } from "next";

/**
 * This computer's own local-network addresses (e.g. 192.168.1.58), so the
 * site also works fully when opened from a phone on the same Wi-Fi. Computed
 * at startup, so it follows the address your router hands out.
 */
function localAddresses(): string[] {
  const found = new Set<string>();
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list ?? []) {
      if (a.family === "IPv4" && !a.internal) found.add(a.address);
    }
  }
  for (const extra of (process.env.ALLOWED_DEV_ORIGINS || "").split(",")) {
    if (extra.trim()) found.add(extra.trim());
  }
  return [...found];
}

const nextConfig: NextConfig = {
  // Video processing runs in the Node.js server; nothing to bundle for the edge.
  poweredByHeader: false,
  images: { unoptimized: true },
  // Pin the project root so a stray package-lock.json in a parent folder
  // (e.g. the home folder) doesn't confuse Turbopack.
  turbopack: { root: path.resolve(".") },
  // Let `npm run dev` serve live reload to this computer's network address.
  allowedDevOrigins: localAddresses(),
};

export default nextConfig;
