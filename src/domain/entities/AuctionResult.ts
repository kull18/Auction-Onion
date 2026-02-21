export interface AuctionResult {
  id: string;
  winnerUserId: string | null;
  finalPrice: number;
  totalBids: number;
  totalParticipants: number;
  startedAt: string;
  endedAt: string;
}

export function createAuctionResult(
  id: string,
  winnerUserId: string | null,
  finalPrice: number,
  totalBids: number,
  totalParticipants: number,
  startedAt: string
): AuctionResult {
  return {
    id,
    winnerUserId,
    finalPrice,
    totalBids,
    totalParticipants,
    startedAt,
    endedAt: new Date().toISOString(),
  };
}
