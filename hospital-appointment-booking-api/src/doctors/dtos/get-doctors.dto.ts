import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GetDoctorDto {
  @ApiPropertyOptional({
    example: 'John Smith',
    description: 'Search doctors by name',
  })
  @IsOptional()
  @IsString()
  searchByName?: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Search doctor by ID',
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  searchByID?: number;

  @ApiPropertyOptional({
    example: 'Cardiology',
    description: 'Search doctors by specialization',
  })
  @IsOptional()
  @IsString()
  searchBySpecialization?: string;
}
