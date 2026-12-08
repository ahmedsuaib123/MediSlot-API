import {Body,Controller,Get,Param,ParseIntPipe,Patch,Post,Query,Req} from '@nestjs/common';
import {ApiTags,ApiOperation,ApiResponse,ApiBearerAuth,ApiBody,ApiParam,ApiUnauthorizedResponse,ApiForbiddenResponse} from '@nestjs/swagger';
import type { Request } from 'express';

import { PatientsService } from './patients.service.js';
import type { CurrentUser } from './patients.service.js';
import { UpdatePatientDto } from './dtos/update-patient.dto.js';
import { ListPatientsDto } from './dtos/list-patients.dto.js';
import { CreatePatientDto } from './dtos/create-patient.dto.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';

@ApiTags('Patients')
@ApiBearerAuth('JWT-auth')
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all patients with pagination' })
  @ApiResponse({ status: 200, description: 'Patients retrieved successfully.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can access this endpoint.' })
  list(@Query() q: ListPatientsDto) {
    return this.patientsService.list(q);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a patient profile' })
  @ApiBody({ type: CreatePatientDto })
  @ApiResponse({ status: 201, description: 'Patient created successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid patient information.' })
  @ApiResponse({ status: 409, description: 'Patient profile already exists.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can create patient profiles.' })
  create(@Body() dto: CreatePatientDto) {
    return this.patientsService.createPatient(dto);
  }

  @Get('me')
  @Roles(UserRole.PATIENT)
  @ApiOperation({ summary: 'Get the current patient profile' })
  @ApiResponse({ status: 200, description: 'Patient profile retrieved successfully.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only patients can access this endpoint.' })
  getMyProfile(@Req() req: Request) {
    const user = req.user as CurrentUser;
    return this.patientsService.getMyProfile(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a patient profile by ID' })
  @ApiParam({ name: 'id', description: 'Patient ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Patient profile retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Patient not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Access denied.' })
  getpatient(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    return this.patientsService.getPatientById(id, req.user as CurrentUser);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a patient profile' })
  @ApiParam({ name: 'id', description: 'Patient ID', example: 1 })
  @ApiBody({ type: UpdatePatientDto })
  @ApiResponse({ status: 200, description: 'Patient profile updated successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid update information.' })
  @ApiResponse({ status: 404, description: 'Patient not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Access denied.' })
  updatePatient(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePatientDto,
    @Req() req: Request,
  ) {
    return this.patientsService.updatePatient(id, dto, req.user as CurrentUser);
  }
}
