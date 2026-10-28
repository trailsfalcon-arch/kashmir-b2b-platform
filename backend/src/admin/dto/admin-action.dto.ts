import { IsEnum, IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';
import { AgentType } from '../../users/entities/user.entity';

export class SetAgentTierDto {
  @IsEnum(AgentType, { message: 'agent_type must be either local or outbound' })
  agent_type: AgentType;
}

export class LockCategoryDto {
  @IsString()
  @IsNotEmpty({ message: 'category is required' })
  category: string;
}

export class ReasonDto {
  @IsString()
  @IsNotEmpty({ message: 'reason is required' })
  @MaxLength(1000)
  reason: string;
}

export class OptionalNotesDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
