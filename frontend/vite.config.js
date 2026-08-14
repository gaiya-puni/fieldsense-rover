import { defineConfig } from "vite";
import uni from "@dcloudio/vite-plugin-uni";

export default defineConfig({
  plugins: [uni()],
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: "http://192.168.0.100:8000",
        changeOrigin: true,
      },
    },
  },
});
