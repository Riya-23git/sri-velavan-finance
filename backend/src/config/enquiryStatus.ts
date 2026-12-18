import type { EnquiryStatus } from '../db/schema';

/** The admin works with five statuses. Two older ones stay valid in the database and are counted under the nearest of the five. */
export const STATUS_LABEL: Record<EnquiryStatus, string> = {
  SUBMITTED: 'New', UNDER_REVIEW: 'New', CONTACT_CUSTOMER: 'Called', MORE_INFO_REQUESTED: 'Called',
  APPROVED: 'Approved', REJECTED: 'Rejected', COMPLETED: 'Completed',
};
export const STATUS_GROUP: Partial<Record<EnquiryStatus, EnquiryStatus[]>> = {
  SUBMITTED: ['SUBMITTED', 'UNDER_REVIEW'],
  CONTACT_CUSTOMER: ['CONTACT_CUSTOMER', 'MORE_INFO_REQUESTED'],
};
