import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PreferredHotel } from './entities/preferred-hotel.entity';
import { AddPreferredHotelDto } from './dto';

@Injectable()
export class AgentPreferencesService {
  constructor(
    @InjectRepository(PreferredHotel)
    private readonly prefRepo: Repository<PreferredHotel>,
  ) {}

  // Add a hotel to preferred list
  async addPreferred(agentId: string, dto: AddPreferredHotelDto): Promise<PreferredHotel> {
    const existing = await this.prefRepo.findOne({
      where: { agent_id: agentId, hotel_id: dto.hotel_id },
    });

    if (existing) {
      throw new ConflictException('This hotel is already in your preferred list');
    }

    const pref = this.prefRepo.create({
      agent_id: agentId,
      hotel_id: dto.hotel_id,
      destination: dto.destination,
      notes: dto.notes,
      priority: dto.priority || 0,
    });

    return this.prefRepo.save(pref);
  }

  // Get agent's preferred hotels (optionally by destination)
  async getPreferred(agentId: string, destination?: string): Promise<PreferredHotel[]> {
    const query = this.prefRepo
      .createQueryBuilder('pref')
      .leftJoinAndSelect('pref.hotel', 'hotel')
      .where('pref.agent_id = :agentId', { agentId })
      .orderBy('pref.priority', 'DESC')
      .addOrderBy('pref.created_at', 'ASC');

    if (destination) {
      query.andWhere('LOWER(pref.destination) = LOWER(:dest)', { dest: destination });
    }

    return query.getMany();
  }

  // Get preferred hotel IDs for a destination (used by search)
  async getPreferredHotelIds(agentId: string, destination?: string): Promise<string[]> {
    const prefs = await this.getPreferred(agentId, destination);
    return prefs.map(p => p.hotel_id);
  }

  // Remove from preferred list
  async removePreferred(agentId: string, hotelId: string): Promise<{ message: string }> {
    const pref = await this.prefRepo.findOne({
      where: { agent_id: agentId, hotel_id: hotelId },
    });

    if (!pref) throw new NotFoundException('Hotel not in your preferred list');

    await this.prefRepo.remove(pref);
    return { message: 'Hotel removed from preferred list' };
  }

  // Update notes or priority
  async updatePreferred(
    agentId: string,
    hotelId: string,
    updates: { notes?: string; priority?: number },
  ): Promise<PreferredHotel> {
    const pref = await this.prefRepo.findOne({
      where: { agent_id: agentId, hotel_id: hotelId },
    });

    if (!pref) throw new NotFoundException('Hotel not in your preferred list');

    if (updates.notes !== undefined) pref.notes = updates.notes;
    if (updates.priority !== undefined) pref.priority = updates.priority;

    return this.prefRepo.save(pref);
  }
}
