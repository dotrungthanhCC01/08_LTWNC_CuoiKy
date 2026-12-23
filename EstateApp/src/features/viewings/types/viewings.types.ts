export type ViewingStatus =
  | 'REQUESTED'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'CANCEL_REQUESTED'
  | 'CANCELLED';

export type ViewingCancelReason = 'TENANT' | 'LISTING_DEPOSITED';

export type Viewing = {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantId: string;
  ownerId: string;
  status: ViewingStatus;
  cancelReason: ViewingCancelReason | null;
  note: string | null;
  responseNote: string | null;
  confirmedAt: string | null;
  cancelRequestedAt: string | null;
  createdAt: string;
};

export type ViewingDecision = 'ACCEPT' | 'DECLINE' | 'APPROVE_CANCEL';
