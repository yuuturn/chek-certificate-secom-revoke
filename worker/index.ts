import { handle } from '@astrojs/cloudflare/handler';
import { checkHostname } from './check';
import { createFetchHandler } from './http';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      return createFetchHandler({ check: checkHostname, assets: env.ASSETS })(request);
    }
    return handle(request, env, ctx);
  }
};
