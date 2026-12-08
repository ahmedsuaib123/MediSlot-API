import { Type } from 'class-transformer';
import {IsEnum,IsInt,IsOptional,Matches,Min} from 'class-validator';
import {ApiPropertyOptional} from '@nestjs/swagger';
import { PaginationDto } from '../../common/pagination.dto.js';
import { AppointmentStatus } from '../entities/appointments.entity.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class ListAppointmentsDto extends PaginationDto {
  @ApiPropertyOptional({
    enum: AppointmentStatus,
    description: 'Filter appointments by status',
  })
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @ApiPropertyOptional({
    example: 1,
    description: 'Filter appointments by doctor ID',
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  doctorId?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'Filter appointments by patient ID',
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  patientId?: number;

  @ApiPropertyOptional({
    example: '2026-12-15',
    description: 'Filter appointments by date (YYYY-MM-DD)',
  })
  @IsOptional()
  @Matches(DATE, { message: 'date must be YYYY-MM-DD' })
  date?: string;
}

export class ScheduleQueryDto {
  @ApiPropertyOptional({
    enum: AppointmentStatus,
    description: 'Filter doctor schedule by appointment status',
  })
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @ApiPropertyOptional({
    example: '2026-12-15',
    description: 'Filter schedule by date (YYYY-MM-DD)',
  })
  @IsOptional()
  @Matches(DATE, { message: 'date must be YYYY-MM-DD' })
  date?: string;
}
