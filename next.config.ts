import type { NextConfig } from "next";

const config: NextConfig = {
  env: { APP_VERSION: process.env.AWS_COMMIT_ID ?? "local" },
};

export default config;
