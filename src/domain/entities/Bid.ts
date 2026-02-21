export type BidStatus = "accepted" | "rejected";

export interface Bid {
  id: string;
  userId: string;
  amount: number;
  status: BidStatus;
  createdAt: string;
}

export function createBid(
  id: string,
  userId: string,
  amount: number,
  status: BidStatus
): Bid {
  return {
    id,
    userId,
    amount,
    status,
    createdAt: new Date().toISOString(),
  };
}
