import { IParticipantRepository } from "../../domain/repositories/IParticipantRepository";
import { ParticipantLeftDto } from "../dtos/AuctionDtos";

export class DisconnectParticipantUseCase {
  constructor(private readonly participantRepo: IParticipantRepository) {}

  async execute(userId: string, totalConnected: number): Promise<ParticipantLeftDto> {
    await this.participantRepo.disconnect(userId);
    return {
      type: "participant_left",
      data: { userId, totalConnected },
    };
  }
}
