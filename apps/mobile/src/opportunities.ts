import {
  createApiClient,
  fetchOpportunities,
  fetchOpportunity,
  type OpportunityListResult,
  type OpportunityQuery,
  type OpportunityResult,
  type OpportunitySummary,
} from '@film/contracts';
import {
  compensationLabels,
  type ApplicationDraft,
  type OpportunityQuery as DomainOpportunityQuery,
} from '@film/domain';
import { apiBaseUrl } from './api';

/** The filters a person can set (paging is handled separately). */
export type OpportunityFilters = Pick<
  DomainOpportunityQuery,
  'category' | 'q' | 'group' | 'location' | 'paid'
>;
export type OpportunityLoader = (
  filters: OpportunityFilters,
  cursor?: string,
) => Promise<OpportunityListResult>;
export type OpportunityDetailLoader = (id: string) => Promise<OpportunityResult>;

export const OPPORTUNITY_PAGE_SIZE = 10;

export const loadOpportunities: OpportunityLoader = (filters, cursor) =>
  fetchOpportunities(createApiClient(apiBaseUrl()), {
    ...filters,
    cursor,
    limit: OPPORTUNITY_PAGE_SIZE,
  } as OpportunityQuery);

export const loadOpportunity: OpportunityDetailLoader = (id) =>
  fetchOpportunity(createApiClient(apiBaseUrl()), id);

export const statusLabels = {
  open: 'Open',
  closing_soon: 'Closing soon',
  closed: 'Closed',
} as const;

/** "Paid · Day rate" */
export function payLine(listing: Pick<OpportunitySummary, 'compensation' | 'compensationNote'>) {
  const label = compensationLabels[listing.compensation];
  return listing.compensationNote ? `${label} · ${listing.compensationNote}` : label;
}

/** Where a draft is kept. Injectable so screens can be tested without shared state. */
export interface DraftStore {
  read(id: string): ApplicationDraft | undefined;
  write(id: string, draft: ApplicationDraft): void;
  clear(id: string): void;
}

/**
 * Drafts live in memory: they last while the app is open and are gone when it is
 * closed. Nothing is written to the phone's storage or sent anywhere. Durable drafts
 * arrive with member accounts, when they can be stored against the member.
 */
export function createMemoryDraftStore(): DraftStore {
  const drafts = new Map<string, ApplicationDraft>();
  return {
    read: (id) => drafts.get(id),
    write: (id, draft) => void drafts.set(id, draft),
    clear: (id) => void drafts.delete(id),
  };
}
export const sessionDrafts = createMemoryDraftStore();
