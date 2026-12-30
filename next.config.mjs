const backend = new URL(process.env.BACKEND_URL ?? "http://127.0.0.1:8000");
// Set MEDIA_HOST to the public address of the picture bucket, so its pictures are resized here as well.
const media = process.env.MEDIA_HOST ? new URL(/^https?:/.test(process.env.MEDIA_HOST) ? process.env.MEDIA_HOST : `https://${process.env.MEDIA_HOST}`) : null;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false, // The badge sits on top of the player's play button.
  // The template's Bootstrap copy uses older Sass syntax that still works but fills the log with notices.
  sassOptions: { quietDeps: true, silenceDeprecations: ["mixed-decls", "legacy-js-api"] },
  env: { PICTURE_HOSTS: [backend.host, media?.host].filter(Boolean).join(" ") },
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 3600,
    remotePatterns: [
      { protocol: backend.protocol.replace(":", ""), hostname: backend.hostname, port: backend.port, pathname: "/storage/**" },
      ...(media ? [{ protocol: media.protocol.replace(":", ""), hostname: media.hostname, port: media.port }] : []),
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
