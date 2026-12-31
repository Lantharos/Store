import { bindings, defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "schelf-site",
    compatibilityDate: "2026-11-01",
    compatibilityFlags: ["nodejs_compat"],
    env: {
      ASSETS: bindings.assets(),
      API: bindings.worker({ worker: "schelf" }),
    },
  },
})
