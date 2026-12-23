import type { ApiClient, ApiSchemas } from './client';

export type StaffIdentity = ApiSchemas['StaffIdentity'];
export type AdminOverview = ApiSchemas['AdminOverview'];
export type VerificationList = ApiSchemas['VerificationList'];
export type VerificationCase = ApiSchemas['VerificationCase'];
export type VerificationDecision = ApiSchemas['VerificationDecision'];
export type ListingReviewList = ApiSchemas['ListingReviewList'];
export type ListingReviewCase = ApiSchemas['ListingReviewCase'];
export type ListingDecision = ApiSchemas['ListingDecision'];
export type ContentReportList = ApiSchemas['ContentReportList'];
export type ContentReport = ApiSchemas['ContentReport'];
export type ReportDecision = ApiSchemas['ReportDecision'];
export type MemberAccountList = ApiSchemas['MemberAccountList'];
export type MemberAccount = ApiSchemas['MemberAccount'];
export type MemberAccountDetail = ApiSchemas['MemberAccountDetail'];
export type AccountAction = ApiSchemas['AccountAction'];
export type SubmissionFlagList = ApiSchemas['SubmissionFlagList'];
export type SubmissionFlag = ApiSchemas['SubmissionFlag'];
export type SubmissionFlagDecision = ApiSchemas['SubmissionFlagDecision'];
export type PartnerOrganizationList = ApiSchemas['PartnerOrganizationList'];
export type PartnerOrganization = ApiSchemas['PartnerOrganization'];
export type PartnerOrganizationDetail = ApiSchemas['PartnerOrganizationDetail'];
export type SeatRemoval = ApiSchemas['SeatRemoval'];
export type RightsComplaintList = ApiSchemas['RightsComplaintList'];
export type RightsComplaint = ApiSchemas['RightsComplaint'];
export type RightsDecision = ApiSchemas['RightsDecision'];
export type StaffCaseList = ApiSchemas['StaffCaseList'];
export type StaffCase = ApiSchemas['StaffCase'];
export type ProfileReviewDecision = ApiSchemas['ProfileReviewDecision'];
export type SupportDecision = ApiSchemas['SupportDecision'];
export type AppealDecision = ApiSchemas['AppealDecision'];
export type PartnerStatusDecision = ApiSchemas['PartnerStatusDecision'];
export type AnnouncementList = ApiSchemas['AnnouncementList'];
export type Announcement = ApiSchemas['Announcement'];
export type AnnouncementDraft = ApiSchemas['AnnouncementDraft'];
export type AdminInsights = ApiSchemas['AdminInsights'];
export type AdminSystemStatus = ApiSchemas['AdminSystemStatus'];
export type StaffDirectory = ApiSchemas['StaffDirectory'];
export type PlatformSettings = ApiSchemas['PlatformSettings'];
export type AuditPage = ApiSchemas['AuditResponse'];
export type AuditEntry = ApiSchemas['AuditEntry'];

/** Why an admin call did not return data. Screens map each to its own state. */
export type AdminFailure =
  'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'invalid' | 'unavailable';
/**
 * `detail` is the machine-readable status the API attached to a refusal, when it sent one
 * (for example "organization_unverified"), so a screen can explain a conflict precisely.
 */
export type AdminResult<T> =
  { ok: true; data: T } | { ok: false; reason: AdminFailure; detail?: string };

const reasons: Record<number, AdminFailure> = {
  400: 'invalid',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
};

function detailOf(error: unknown): string | undefined {
  const status = (error as { error?: { details?: { status?: unknown } } } | undefined)?.error
    ?.details?.status;
  return typeof status === 'string' ? status : undefined;
}

async function call<T>(
  run: () => Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<AdminResult<T>> {
  try {
    const { data, error, response } = await run();
    if (data !== undefined) return { ok: true, data };
    const detail = detailOf(error);
    return {
      ok: false,
      reason: reasons[response.status] ?? 'unavailable',
      ...(detail === undefined ? {} : { detail }),
    };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Typed calls to the agency admin API. None of them throws. */
export function adminApi(client: ApiClient) {
  return {
    me: () => call<StaffIdentity>(() => client.GET('/admin/v1/me')),
    overview: () => call<AdminOverview>(() => client.GET('/admin/v1/overview')),
    verificationCases: () =>
      call<VerificationList>(() => client.GET('/admin/v1/verification-cases')),
    decideVerification: (id: string, body: VerificationDecision) =>
      call<VerificationCase>(() =>
        client.POST('/admin/v1/verification-cases/{id}/decision', {
          params: { path: { id } },
          body,
        }),
      ),
    listingReviews: () => call<ListingReviewList>(() => client.GET('/admin/v1/listing-reviews')),
    decideListingReview: (id: string, body: ListingDecision) =>
      call<ListingReviewCase>(() =>
        client.POST('/admin/v1/listing-reviews/{id}/decision', { params: { path: { id } }, body }),
      ),
    contentReports: () => call<ContentReportList>(() => client.GET('/admin/v1/content-reports')),
    decideContentReport: (id: string, body: ReportDecision) =>
      call<ContentReport>(() =>
        client.POST('/admin/v1/content-reports/{id}/decision', { params: { path: { id } }, body }),
      ),
    people: (query: { q?: string; status?: MemberAccount['status'] } = {}) =>
      call<MemberAccountList>(() => client.GET('/admin/v1/people', { params: { query } })),
    person: (id: string) =>
      call<MemberAccountDetail>(() =>
        client.GET('/admin/v1/people/{id}', { params: { path: { id } } }),
      ),
    actOnPerson: (id: string, body: AccountAction) =>
      call<MemberAccountDetail>(() =>
        client.POST('/admin/v1/people/{id}/action', { params: { path: { id } }, body }),
      ),
    submissionFlags: () => call<SubmissionFlagList>(() => client.GET('/admin/v1/submission-flags')),
    decideSubmissionFlag: (id: string, body: SubmissionFlagDecision) =>
      call<SubmissionFlag>(() =>
        client.POST('/admin/v1/submission-flags/{id}/decision', {
          params: { path: { id } },
          body,
        }),
      ),
    partnerOrganizations: () =>
      call<PartnerOrganizationList>(() => client.GET('/admin/v1/partner-organizations')),
    partnerOrganization: (id: string) =>
      call<PartnerOrganizationDetail>(() =>
        client.GET('/admin/v1/partner-organizations/{id}', { params: { path: { id } } }),
      ),
    removePartnerSeat: (id: string, body: SeatRemoval) =>
      call<PartnerOrganizationDetail>(() =>
        client.POST('/admin/v1/partner-organizations/{id}/seat-removal', {
          params: { path: { id } },
          body,
        }),
      ),
    rightsComplaints: () =>
      call<RightsComplaintList>(() => client.GET('/admin/v1/rights-complaints')),
    decideRightsComplaint: (id: string, body: RightsDecision) =>
      call<RightsComplaint>(() =>
        client.POST('/admin/v1/rights-complaints/{id}/decision', {
          params: { path: { id } },
          body,
        }),
      ),
    profileReviews: () => call<StaffCaseList>(() => client.GET('/admin/v1/profile-reviews')),
    decideProfileReview: (id: string, body: ProfileReviewDecision) =>
      call<StaffCase>(() =>
        client.POST('/admin/v1/profile-reviews/{id}/decision', { params: { path: { id } }, body }),
      ),
    appeals: () => call<StaffCaseList>(() => client.GET('/admin/v1/appeals')),
    decideAppeal: (id: string, body: AppealDecision) =>
      call<StaffCase>(() =>
        client.POST('/admin/v1/appeals/{id}/decision', { params: { path: { id } }, body }),
      ),
    partnerStatusRequests: () =>
      call<StaffCaseList>(() => client.GET('/admin/v1/partner-status-requests')),
    decidePartnerStatusRequest: (id: string, body: PartnerStatusDecision) =>
      call<StaffCase>(() =>
        client.POST('/admin/v1/partner-status-requests/{id}/decision', {
          params: { path: { id } },
          body,
        }),
      ),
    supportRequests: () => call<StaffCaseList>(() => client.GET('/admin/v1/support-requests')),
    decideSupportRequest: (id: string, body: SupportDecision) =>
      call<StaffCase>(() =>
        client.POST('/admin/v1/support-requests/{id}/decision', { params: { path: { id } }, body }),
      ),
    announcements: () => call<AnnouncementList>(() => client.GET('/admin/v1/announcements')),
    draftAnnouncement: (body: AnnouncementDraft) =>
      call<Announcement>(() => client.POST('/admin/v1/announcements', { body })),
    publishAnnouncement: (id: string) =>
      call<Announcement>(() =>
        client.POST('/admin/v1/announcements/{id}/publication', { params: { path: { id } } }),
      ),
    withdrawAnnouncement: (id: string, body: { reason: string }) =>
      call<Announcement>(() =>
        client.POST('/admin/v1/announcements/{id}/withdrawal', { params: { path: { id } }, body }),
      ),
    insights: () => call<AdminInsights>(() => client.GET('/admin/v1/insights')),
    systemStatus: () => call<AdminSystemStatus>(() => client.GET('/admin/v1/system')),
    staffDirectory: () => call<StaffDirectory>(() => client.GET('/admin/v1/staff')),
    settings: () => call<PlatformSettings>(() => client.GET('/admin/v1/settings')),
    auditLog: (query: { cursor?: string; limit?: number } = {}) =>
      call<AuditPage>(() => client.GET('/admin/v1/audit-log', { params: { query } })),
  };
}
