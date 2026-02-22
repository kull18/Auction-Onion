import { AuctionResult } from "../entities/AuctionResult";

export interface IAuctionResultRepository {
  save(result: AuctionResult): Promise<void>;
  findLatest(): Promise<AuctionResult | null>;
  findByAuctionId(auctionId: string): Promise<AuctionResult | null>;
}