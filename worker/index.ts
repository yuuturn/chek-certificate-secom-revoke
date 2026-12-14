import { checkHostname } from './check';
import { createFetchHandler, type AssetsFetcher } from './http';

interface Env {
  ASSETS: AssetsFetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return createFetchHandler({ check: checkHostname, assets: env.ASSETS })(request);
  }
};
