import { defineWranglerConfig } from "wrangler/experimental-config"

export default defineWranglerConfig({
  assetsDirectory: "web/.cloudflare/output/v1/workers/default/assets",
})
