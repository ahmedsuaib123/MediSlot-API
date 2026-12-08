import { Type } from 'class-transformer';
import {IsInt,IsNotEmpty,IsString,MaxLength,Min} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BookAppointmentDto {
  @ApiProperty({
    example: 1,
    description: 'ID of the available appointment slot',
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  slotId: number;

  @ApiProperty({
    example: 'Regular health checkup',
    description: 'Reason for booking the appointment',
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}
