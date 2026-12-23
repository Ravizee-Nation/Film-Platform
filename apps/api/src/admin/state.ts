import type { StaffCase } from '@film/domain';
import {
  createDemoAppealCases,
  createDemoPartnerStatusCases,
  createDemoProfileCases,
  createDemoSupportCases,
} from '../demo/operations';

/** Queues shared by the admin route plugins, so the overview can count all of them. */
export interface AdminQueues {
  profiles: StaffCase[];
  support: StaffCase[];
  appeals: StaffCase[];
  partnerStatus: StaffCase[];
}

export function createAdminQueues(demoContent: 'on' | 'off', now = new Date()): AdminQueues {
  return demoContent === 'on'
    ? {
        profiles: createDemoProfileCases(now),
        support: createDemoSupportCases(now),
        appeals: createDemoAppealCases(now),
        partnerStatus: createDemoPartnerStatusCases(now),
      }
    : { profiles: [], support: [], appeals: [], partnerStatus: [] };
}
