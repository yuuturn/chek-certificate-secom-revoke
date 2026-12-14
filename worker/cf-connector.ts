import { connect } from 'cloudflare:sockets';
import type { SocketLike, TlsConnector } from './tls/client';

/**
 * Opens a plain TCP connection. The TLS handshake itself is performed by
 * `worker/tls/client.ts` so that the Certificate message can be inspected.
 */
export const connectCloudflareSocket: TlsConnector = (hostname, port): SocketLike => {
  return connect({ hostname, port }, { secureTransport: 'off' });
};
