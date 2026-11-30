/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { hostname: "images.pexels.com" },
      { hostname: "res.cloudinary.com" },
      { hostname: "img.clerk.com" },
    ],
  },
  serverExternalPackages: ["pdf-lib"],
  webpack: (config, { dev }) => {
    if (dev) {
      // Prevent Windows/OneDrive filesystem locking from corrupting .next webpack vendor-chunks
      config.cache = { type: "memory" };
    }
    return config;
  },
};

export default nextConfig;
