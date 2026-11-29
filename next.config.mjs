import { responseHeaders } from "./scripts/headers.mjs";

const nextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: Object.entries(responseHeaders()).map(([key, value]) => ({
          key,
          value,
        })),
      },
    ];
  },
};
export default nextConfig;
