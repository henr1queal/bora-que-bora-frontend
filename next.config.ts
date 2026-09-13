import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // gera um server bundle mínimo e autocontido em .next/standalone — é o que o Dockerfile copia.
  output: "standalone",
};

export default nextConfig;
