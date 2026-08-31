import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Build normal: cliente HTTP real. Build offline (--mode offline, via .env.offline):
// tudo num único HTML com API mock em memória, para abrir sem servidor.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const offline = env.VITE_OFFLINE === "true";
  return {
    plugins: [react(), ...(offline ? [viteSingleFile()] : [])],
    server: { port: 5173 },
  };
});
