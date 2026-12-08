import {IsDateString,IsInt,IsNotEmpty,IsString,Matches,Min} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSlotDto {
  @ApiProperty({
    example: 1,
    description: 'ID of the doctor assigned to this slot',
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  doctorId: number;

  @ApiProperty({
    example: '2026-12-15',
    description: 'Appointment slot date in ISO date format (YYYY-MM-DD)',
  })
  @IsDateString({
    strict: true,
  })
  @IsNotEmpty()
  slotDate: string;

  @ApiProperty({
    example: '09:00',
    description: 'Slot start time in 24-hour HH:mm format',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  start_time: string;

  @ApiProperty({
    example: '09:30',
    description: 'Slot end time in 24-hour HH:mm format',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  end_time: string;
}
