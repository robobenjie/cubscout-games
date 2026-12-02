import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  output: process.env.REDWOOD_STATIC_EXPORT === "1" ? "export" : undefined,
  transpilePackages: ["@tv-arcade/kit"],
};

export default config;
