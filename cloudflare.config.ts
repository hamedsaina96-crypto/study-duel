import { bindings, defineConfig, exports } from "cf/config";

export default defineConfig({
  worker: {
    name: "study-duel",
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-14",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      AI: bindings.ai(),
      ROOMS: bindings.durableObject({ worker: "study-duel", exportName: "StudyRoom" }),
      NINJA_ROOMS: bindings.durableObject({ worker: "study-duel", exportName: "NinjaRoom" }),
    },
    exports: {
      StudyRoom: exports.durableObject({ storage: "sqlite" }),
      NinjaRoom: exports.durableObject({ storage: "sqlite" }),
    },
    observability: {
      enabled: true,
      headSamplingRate: 1,
      logs: { enabled: true, headSamplingRate: 1, invocationLogs: true, persist: true },
      traces: { enabled: true, headSamplingRate: 1, persist: true },
    },
  },
});
