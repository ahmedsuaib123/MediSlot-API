import {IsDateString,IsNotEmpty,IsString,Matches,ValidateIf} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSlotDto {
  @ApiPropertyOptional({
    example: '2026-12-16',
    description: 'Updated appointment slot date (YYYY-MM-DD)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsDateString({
    strict: true,
  })
  @IsNotEmpty()
  slotDate?: string;

  @ApiPropertyOptional({
    example: '10:00',
    description: 'Updated slot start time in 24-hour HH:mm format',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  start_time?: string;

  @ApiPropertyOptional({
    example: '10:30',
    description: 'Updated slot end time in 24-hour HH:mm format',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  end_time?: string;
}
