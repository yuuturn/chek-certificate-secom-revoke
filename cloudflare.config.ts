import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "secom-cert-reissue-checker",
		compatibilityDate: "2026-12-08",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "worker/index.ts",
		assets: {
			runWorkerFirst: [
				"/api/*",
			],
		},
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
