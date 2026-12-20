import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    // Enable automatic image optimization (WebP/AVIF conversion, resizing)
    formats: ["image/avif", "image/webp"],
    // Cache optimized images for 1 year (they rarely change)
    minimumCacheTTL: 31536000,
    // Allow remote images from Cloudinary (used for uploaded content)
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  // Compress responses (gzip/brotli)
  compress: true,
  // Generate ETags for caching
  generateEtags: true,
  async headers() {
    return [
      {
        // Aset OCR (Tesseract worker + core WASM + data bahasa) berukuran
        // ~12 MB dan hanya berubah saat versi tesseract.js dinaikkan — cache
        // setahun agar pendaftar berikutnya tidak mengunduh ulang.
        source: "/ocr/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
