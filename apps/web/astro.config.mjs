import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://hexagrams-learning-web.pages.dev",
  integrations: [sitemap()]
});
