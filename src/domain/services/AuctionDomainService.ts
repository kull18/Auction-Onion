import { AuctionState, AUCTION_CONFIG, createInitialAuctionState } from "../entities/AuctionState";

export interface BidValidationResult {
  valid:          boolean;
  expectedAmount: number;
  reason?:        string;
}

export class AuctionDomainService {
  private state: AuctionState = createInitialAuctionState();

  getState(): Readonly<AuctionState> {
    return { ...this.state };
  }

  start(
    auctionId:       string,
    productName:     string,
    lotNumber:       string,
    productImageUrl: string | null,
    startingPrice:   number,
    durationSeconds: number
  ): void {
    this.state = {
      ...this.state,
      auctionId,
      productName,
      lotNumber,
      productImageUrl,
      currentPrice:  startingPrice,
      isActive:      true,
      startedAt:     new Date().toISOString(),
      timeRemaining: durationSeconds,
    };
  }

  close(): void {
    this.state = { ...this.state, isActive: false };
  }

  decrementTimer(): void {
    if (this.state.timeRemaining > 0) {
      this.state = { ...this.state, timeRemaining: this.state.timeRemaining - 1 };
    }
  }

  extendTimerIfNeeded(): boolean {
    if (this.state.timeRemaining < AUCTION_CONFIG.EXTEND_THRESHOLD_SECONDS) {
      this.state = { ...this.state, timeRemaining: AUCTION_CONFIG.EXTEND_THRESHOLD_SECONDS };
      return true;
    }
    return false;
  }

  validateBid(amount: number): BidValidationResult {
    const expectedAmount = this.state.currentPrice + AUCTION_CONFIG.BID_INCREMENT;
    if (!this.state.isActive) {
      return { valid: false, expectedAmount, reason: "Auction is not active" };
    }
    if (amount !== expectedAmount) {
      return {
        valid: false,
        expectedAmount,
        reason: `Expected $${expectedAmount}, got $${amount}`,
      };
    }
    return { valid: true, expectedAmount };
  }

  applyBid(userId: string, nickname: string, amount: number): void {
    this.state = {
      ...this.state,
      currentPrice:   amount,
      leaderId:       userId,
      leaderNickname: nickname,
    };
  }

  isTimeUp(): boolean {
    return this.state.timeRemaining <= 0;
  }

  shouldBroadcastTick(): boolean {
    const t = this.state.timeRemaining;
    return t % 5 === 0 || t <= 10;
  }
}