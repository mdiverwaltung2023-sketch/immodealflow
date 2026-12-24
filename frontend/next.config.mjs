/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    // Symbolfotos der Anmeldeseiten und des Dashboards, ausgeliefert über die eigene Domain
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-**" }],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000
  }
};

export default nextConfig;
