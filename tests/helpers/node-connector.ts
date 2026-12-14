import { connect } from 'node:net';
import type { SocketLike, TlsConnector } from '../../worker/tls/client';

/**
 * Adapts a Node TCP socket to the Web Streams interface used by the TLS probe.
 * This is only used by tests; production uses cloudflare:sockets.
 */
export function connectNodeSocket(hostname: string, port: number): SocketLike {
  const socket = connect({ host: hostname, port });

  return {
    readable: new ReadableStream<Uint8Array>({
      start(controller) {
        socket.on('data', (chunk) => controller.enqueue(new Uint8Array(chunk)));
        socket.on('end', () => {
          try {
            controller.close();
          } catch {
            // The stream may already be closed after an error.
          }
        });
        socket.on('error', (error) => {
          try {
            controller.error(error);
          } catch {
            // The stream may already be errored.
          }
        });
        socket.on('close', () => {
          try {
            controller.close();
          } catch {
            // The stream may already be closed after an error.
          }
        });
      },
      cancel() {
        socket.destroy();
      }
    }),
    writable: new WritableStream<Uint8Array>({
      write(chunk) {
        return new Promise<void>((resolve, reject) => {
          socket.write(chunk, (error) => {
            if (error) {
              reject(error);
            } else {
              resolve();
            }
          });
        });
      },
      close() {
        return new Promise<void>((resolve) => {
          socket.end(() => resolve());
        });
      },
      abort() {
        socket.destroy();
      }
    }),
    async close() {
      socket.destroy();
    }
  };
}

export function localConnector(port: number): TlsConnector {
  return () => connectNodeSocket('127.0.0.1', port);
}
