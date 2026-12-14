import type { CheckResponse } from '../shared/types';
import { connectCloudflareSocket } from './cf-connector';
import { checkHostnameWithConnector, type CheckHostnameOptions } from './check-core';

export function checkHostname(
  rawHostname: string,
  options: CheckHostnameOptions = {}
): Promise<CheckResponse> {
  return checkHostnameWithConnector(rawHostname, connectCloudflareSocket, options);
}
