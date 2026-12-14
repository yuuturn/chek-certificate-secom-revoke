import { readFileSync } from 'node:fs';

function fixturePath(name: string): URL {
  return new URL(`../fixtures/${name}`, import.meta.url);
}

export function readFixtureText(name: string): string {
  return readFileSync(fixturePath(name), 'utf8');
}

export function pemCertificateToDer(name: string): Uint8Array {
  const pem = readFixtureText(name);
  const base64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

export function readFixtureBytes(name: string): Uint8Array {
  return new Uint8Array(readFileSync(fixturePath(name)));
}
