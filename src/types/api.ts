export type Role = 'EMPLOYEE' | 'ADMIN';

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export type ReimbursementStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'PAID';

export type CertificateReviewStatus = 'PENDING_REVIEW' | 'VALID' | 'INVALID';

export type HolidayType = 'NATIONAL' | 'COLLECTIVE_LEAVE';

export type HolidaySource = 'API' | 'MANUAL';

export interface FieldError {
  field: string;
  message: string;
}

export interface ErrorPayload {
  code: string;
  message: string;
  details?: FieldError[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  meta?: PaginationMeta;
  error?: ErrorPayload;
  request_id?: string;
}

export interface UserBrief {
  id: string;
  name: string;
  email: string;
  role: Role;
  must_change_password: boolean;
}

export interface LoginResponse {
  access_token: string;
  expires_at: string;
  user: UserBrief;
}

export interface MeResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  position: string | null;
  department: string | null;
  join_date?: string;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
}

export interface UserResponse extends MeResponse {
  updated_at: string;
}

export interface LeaveTypeView {
  id: string;
  code: string;
  name: string;
  annual_quota_days: number | null;
  allow_certificate: boolean;
  deducts_quota: boolean;
  min_notice_days: number;
  max_consecutive_days_without_certificate: number;
  max_consecutive_days_with_certificate: number | null;
  certificate_grace_days: number;
}

export interface BalanceView {
  year: number;
  total_quota: number;
  approved_used: number;
  pending_reserved: number;
  remaining: number;
  remaining_display: number;
  is_negative: boolean;
}

export interface PreviewLeaveResult {
  total_days: number;
  deducted_days: number;
  streak_total_days: number;
  leave_year: number;
  certificate_due_at: string | null;
  remaining_after: number;
  overlapping_colleagues_count: number;
}

export interface CertificateDTO {
  id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  review_status: CertificateReviewStatus;
  review_note: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface LeaveConflictDTO {
  name: string;
}

export interface LeaveRequestResponse {
  id: string;
  user_id: string;
  leave_type_id: string;
  leave_type_code?: string;
  leave_year: number;
  start_date: string;
  end_date: string;
  total_days: number;
  deducted_days: number;
  certificate_due_at: string | null;
  duplicate_suspected: boolean;
  reason: string;
  status: RequestStatus;
  review_note: string | null;
  reviewed_at: string | null;
  cancel_reason: string | null;
  created_at: string;
  conflicts_count: number;
  conflicts?: LeaveConflictDTO[];
  certificates?: CertificateDTO[];
}

export interface RecalculateSkipped {
  leave_request_id: string;
  user_id: string;
  reason: string;
}

export interface RecalculateResult {
  updated: number;
  skipped: RecalculateSkipped[];
  unchanged: number;
}

export interface ReimbursementCategoryResponse {
  id: string;
  code: string;
  name: string;
  max_amount: number | null;
  is_active: boolean;
}

export interface ReimbursementAttachmentDTO {
  id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface ReimbursementResponse {
  id: string;
  user_id: string;
  category_id: string;
  title: string;
  description?: string | null;
  amount: number;
  approved_amount: number | null;
  expense_date: string;
  status: ReimbursementStatus;
  duplicate_suspected: boolean;
  review_note?: string | null;
  reviewed_at?: string | null;
  paid_at?: string | null;
  payment_note?: string | null;
  cancel_reason?: string | null;
  attachments?: ReimbursementAttachmentDTO[];
  created_at: string;
}

export interface HolidayResponse {
  id: string;
  date: string;
  name: string;
  description: string;
  type: HolidayType;
  source: HolidaySource;
  is_active: boolean;
  is_overridden: boolean;
  override_note: string | null;
  last_synced_at: string | null;
}

export interface SyncHolidayResponse {
  year: number;
  status: string;
  items_received: number;
  items_upserted: number;
  needs_recalculation: boolean;
  message?: string;
}

export interface SyncLogResponse {
  id: string;
  year: number;
  status: string;
  provider: string;
  items_received: number;
  items_upserted: number;
  error: string | null;
  needs_recalculation: boolean;
  created_at: string;
}

export interface MyDashboardResult {
  year: number;
  leave_balances: BalanceView[];
  pending_leaves: number;
  pending_reimbursements: number;
}

export interface AdminDashboardResult {
  pending_leaves: number;
  pending_reimbursements: number;
  approved_leaves_this_month: number;
  approved_reimbursements_amount_this_month: number;
  needs_recalculation: boolean;
}

export interface AuditLogRow {
  ID: string;
  ActorID: string | null;
  Action: string;
  EntityType: string;
  EntityID: string | null;
  Metadata: Record<string, unknown> | null;
  IP: string;
  CreatedAt: string;
}

export interface NotificationRow {
  ID: string;
  Kind: string;
  RecipientUserID: string;
  EntityType: string;
  EntityID: string;
  Payload: Record<string, unknown> | null;
  Status: string;
  Attempts: number;
  NextAttemptAt: string;
  LastError: string | null;
  SentAt: string | null;
  CreatedAt: string;
}
