import { Type } from 'class-transformer';
import {IsInt,IsNotEmpty,IsNumber,IsString,MaxLength,Min,ValidateIf} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateDoctorDto {
  @ApiPropertyOptional({
    example: 'Cardiology',
    description: 'Updated doctor specialization',
    maxLength: 50,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  specialization?: string;

  @ApiPropertyOptional({
    example: 1000,
    description: 'Updated consultation fee',
    minimum: 0,
    type: Number,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber({
    maxDecimalPlaces: 2,
  })
  @Min(0)
  consultationFee?: number;

  @ApiPropertyOptional({
    example: 10,
    description: 'Updated years of experience',
    minimum: 0,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  experienceYear?: number;
}
