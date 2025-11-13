/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  turbopack: {},
  webpack: (config) => {
    const externals = config.externals;

    if (typeof externals === "function") {
      config.externals = ["pino-pretty", "lokijs", "encoding", externals];
    } else if (Array.isArray(externals)) {
      config.externals = [...externals, "pino-pretty", "lokijs", "encoding"];
    } else if (externals) {
      config.externals = [externals, "pino-pretty", "lokijs", "encoding"];
    } else {
      config.externals = ["pino-pretty", "lokijs", "encoding"];
    }

    return config;
  },
};

export default nextConfig;
