/** @type {import('next').NextConfig} */
const nextConfig = {
  // The server image (ops/docker/Dockerfile) needs a self-contained build; `next start` does not.
  output: process.env.PRISM_STANDALONE === "1" ? "standalone" : undefined,
  transpilePackages: [
    // @prism-system:transpile:begin
    "@prism-system/ui-core",
    "@prism-system/ui-system-a",
    "@prism-system/ui-system-b",
    "@prism-system/ui-system-plr",
    // @prism-system:transpile:end
    "@prism-examples/habit-kit",
  ],
};

export default nextConfig;
