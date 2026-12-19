import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Every page is built ahead of time and never revalidated, so no R2 bucket is needed.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
