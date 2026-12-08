import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../common/pagination.dto.js';

export class ListPatientsDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search patients by matching text',
    example: 'John',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
