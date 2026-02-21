import { createParticipant } from "../../domain/entities/Participant";
import { IParticipantRepository } from "../../domain/repositories/IParticipantRepository";
import { AuctionDomainService } from "../../domain/services/AuctionDomainService";
import { AUCTION_CONFIG } from "../../domain/entities/AuctionState";
import { JoinDto, AuctionStateDto, ParticipantJoinedDto } from "../dtos/AuctionDtos";

export interface JoinAuctionResult {
  stateEvent:          AuctionStateDto;
  broadcastEvent:      ParticipantJoinedDto;
  shouldStartAuction:  boolean;
}

export class JoinAuctionUseCase {
  constructor(
    private readonly participantRepo:  IParticipantRepository,
    private readonly auctionService:   AuctionDomainService
  ) {}

  async execute(dto: JoinDto, totalConnected: number): Promise<JoinAuctionResult> {
    const participant = createParticipant(dto.userId, dto.nickname, dto.avatarUrl ?? null);
    await this.participantRepo.upsert(participant);

    const state = this.auctionService.getState();

    const stateEvent: AuctionStateDto = {
      type: "auction_state",
      data: {
        product:         AUCTION_CONFIG.PRODUCT_NAME,
        lotNumber:       AUCTION_CONFIG.LOT_NUMBER,
        currentPrice:    state.currentPrice,
        leaderId:        state.leaderId,
        leaderNickname:  state.leaderNickname,
        timeRemaining:   state.timeRemaining,
        isActive:        state.isActive,
      },
    };

    const broadcastEvent: ParticipantJoinedDto = {
      type: "participant_joined",
      data: { userId: dto.userId, nickname: dto.nickname, totalConnected },
    };

    return { stateEvent, broadcastEvent, shouldStartAuction: !state.isActive };
  }
}
