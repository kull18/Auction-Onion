// ── Inbound DTOs (client → server) ──────────────────────────────────────────

export interface JoinDto {
  userId:    string;
  nickname:  string;
  avatarUrl?: string;
}

export interface PlaceBidDto {
  amount: number;
}

// ── Outbound DTOs (server → client) ─────────────────────────────────────────

export interface AuctionStateDto {
  type: "auction_state";
  data: {
    product:        string;
    lotNumber:      string;
    currentPrice:   number;
    leaderId:       string | null;
    leaderNickname: string | null;
    timeRemaining:  number;
    isActive:       boolean;
  };
}

// ── ACTUALIZADO: auction_started con datos completos ─────────────────────────
export interface AuctionStartedDto {
  type: "auction_started";
  data: {
    auctionId:       string | null;
    product:         string;
    lotNumber:       string;
    startingPrice:   number;
    durationSeconds: number;
  };
}

export interface BidAcceptedDto {
  type: "bid_accepted";
  data: {
    bidId:         string;
    userId:        string;
    nickname:      string;
    newPrice:      number;
    timeRemaining: number;
    extended:      boolean;
  };
}

export interface BidRejectedDto {
  type: "bid_rejected";
  data: { reason: string; currentPrice: number };
}

export interface TimerTickDto {
  type: "timer_tick";
  data: { timeRemaining: number };
}

export interface AuctionClosedDto {
  type: "auction_closed";
  data: {
    winnerId:          string | null;
    winnerNickname:    string | null;
    finalPrice:        number;
    product:           string;
    totalBids:         number;
    totalParticipants: number;
  };
}

export interface ParticipantJoinedDto {
  type: "participant_joined";
  data: { userId: string; nickname: string; totalConnected: number };
}

export interface ParticipantLeftDto {
  type: "participant_left";
  data: { userId: string; totalConnected: number };
}

export interface ErrorDto {
  type: "error";
  data: { message: string };
}

export type ServerEvent =
  | AuctionStateDto
  | AuctionStartedDto
  | BidAcceptedDto
  | BidRejectedDto
  | TimerTickDto
  | AuctionClosedDto
  | ParticipantJoinedDto
  | ParticipantLeftDto
  | ErrorDto;