import {IsEnum,IsString,MaxLength,ValidateIf} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { BloodGroup } from '../../users/entities/users.entity.js';

export class UpdatePatientDto {
  @ApiPropertyOptional({
    description: 'Updated patient blood group',
    enum: BloodGroup,
    example: BloodGroup.O_POSITIVE,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(BloodGroup)
  bloodGroup?: BloodGroup;

  @ApiPropertyOptional({
    description: 'Updated patient residential address',
    example: 'Dhanmondi, Dhaka, Bangladesh',
    maxLength: 1000,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  address?: string;

  @ApiPropertyOptional({
    description: 'Updated emergency contact number',
    example: '01712345678',
    maxLength: 20,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(20)
  emergencyContact?: string;
}
