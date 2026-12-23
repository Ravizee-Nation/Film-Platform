import { createApiClient, fetchSampleConnections, type ConnectionsResult } from '@film/contracts';
import { apiBaseUrl } from './api';

export type ConnectionsLoader = () => Promise<ConnectionsResult>;
export const loadConnections: ConnectionsLoader = () =>
  fetchSampleConnections(createApiClient(apiBaseUrl()));
