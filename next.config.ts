import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.88.25"],
  // Old or short addresses (from earlier links, emails or saved banners) go to the real pages.
  async redirects() {
    return [
      { source: "/terms", destination: "/terms-and-conditions", permanent: true },
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      { source: "/returns-policy", destination: "/return-and-refund-policy", permanent: true },
      { source: "/refund-policy", destination: "/return-and-refund-policy", permanent: true },
      { source: "/contact", destination: "/contact-us", permanent: true },
      { source: "/cart", destination: "/#product", permanent: false },
      { source: "/collections/:path*", destination: "/#product", permanent: false },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "cdn.21st.dev",
      },
    ],
  },
};

export default nextConfig;
