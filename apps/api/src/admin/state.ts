import type { StaffCase } from '@film/domain';
import { createDemoProfileCases, createDemoSupportCases } from '../demo/operations';

/** Queues shared by the admin route plugins, so the overview can count all of them. */
export interface AdminQueues {
  profiles: StaffCase[];
  support: StaffCase[];
}

export function createAdminQueues(demoContent: 'on' | 'off', now = new Date()): AdminQueues {
  return demoContent === 'on'
    ? { profiles: createDemoProfileCases(now), support: createDemoSupportCases(now) }
    : { profiles: [], support: [] };
}
