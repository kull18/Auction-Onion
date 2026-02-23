export interface AuctionState {
  auctionId:       string | null;
  productName:     string | null;    // ← nuevo
  lotNumber:       string | null;    // ← nuevo
  currentPrice:    number;
  leaderId:        string | null;
  leaderNickname:  string | null;
  timeRemaining:   number;
  isActive:        boolean;
  startedAt:       string | null;
}

export const AUCTION_CONFIG = {
  DURATION_SECONDS: 120,
  BID_INCREMENT: 10,
  STARTING_PRICE: 1000,
  EXTEND_THRESHOLD_SECONDS: 30,
  PRODUCT_NAME: "Reloj Chrono-Master",
  LOT_NUMBER: "4421",
} as const;

export function createInitialAuctionState(): AuctionState {
  return {
    auctionId:      null,
    productName:    null,            // ← nuevo
    lotNumber:      null,            // ← nuevo
    currentPrice:   AUCTION_CONFIG.STARTING_PRICE,
    leaderId:       null,
    leaderNickname: null,
    timeRemaining:  AUCTION_CONFIG.DURATION_SECONDS,
    isActive:       false,
    startedAt:      null,
  };
}