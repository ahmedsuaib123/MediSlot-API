import {Body,Controller,Post,Get,Param,ParseIntPipe,Patch,Delete,Req} from '@nestjs/common';
import {ApiTags,ApiOperation,ApiResponse,ApiBearerAuth,ApiBody,ApiParam,ApiUnauthorizedResponse,ApiForbiddenResponse} from '@nestjs/swagger';

import type { Request } from 'express';

import { DoctorsService } from './doctors.service.js';
import { CreateDoctorDto } from './dtos/create-doctor.dto.js';
import { UpdateDoctorDto } from './dtos/update-doctor.dto.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';

type AuthenticatedRequest = Request & {
  user: {
    id: number;
    email: string;
    role: UserRole;
  };
};

@ApiTags('Doctors')
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Roles(UserRole.ADMIN)
  @Post('create-doctor')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a new doctor' })
  @ApiBody({ type: CreateDoctorDto })
  @ApiResponse({ status: 201, description: 'Doctor created successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid doctor information.' })
  @ApiResponse({ status: 409, description: 'Doctor already exists.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can create doctors.' })
  async createDoctor(@Body() doctor: CreateDoctorDto) {
    return this.doctorsService.createDoctor(doctor);
  }

  @Roles(UserRole.ADMIN)
  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get a doctor by ID' })
  @ApiParam({ name: 'id', description: 'Doctor ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Doctor retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Doctor not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can access this endpoint.' })
  async getDoctorById(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.doctorsService.getDoctorById(id);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get all doctors' })
  @ApiResponse({ status: 200, description: 'All doctors retrieved successfully.' })
  async getAllDoctors() {
    return this.doctorsService.getAllDoctors();
  }

  @Public()
  @Get('name/:name')
  @ApiOperation({ summary: 'Find a doctor by name' })
  @ApiParam({ name: 'name', description: 'Doctor name', example: 'John Smith' })
  @ApiResponse({ status: 200, description: 'Doctor search completed successfully.' })
  @ApiResponse({ status: 404, description: 'Doctor not found.' })
  async getDoctorByName(
    @Param('name') name: string,
  ) {
    return this.doctorsService.getDoctorByName(name);
  }

  @Public()
  @Get('specialization/:specialization')
  @ApiOperation({ summary: 'Find doctors by specialization' })
  @ApiParam({
    name: 'specialization',
    description: 'Doctor specialization',
    example: 'Cardiology',
  })
  @ApiResponse({ status: 200, description: 'Doctors retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'No doctors found for this specialization.' })
  async getDoctorBySpecialization(
    @Param('specialization') specialization: string,
  ) {
    return this.doctorsService.getDoctorBySpecialization(
      specialization,
    );
  }

  @Roles(UserRole.ADMIN, UserRole.DOCTOR)
  @Patch(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update doctor information' })
  @ApiParam({ name: 'id', description: 'Doctor ID', example: 1 })
  @ApiBody({ type: UpdateDoctorDto })
  @ApiResponse({ status: 200, description: 'Doctor updated successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid update information.' })
  @ApiResponse({ status: 404, description: 'Doctor not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators or doctors can update doctor information.' })
  async updateDoctor(
    @Param('id', ParseIntPipe) id: number,
    @Body() doctor: UpdateDoctorDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.doctorsService.updateDoctor(
      id,
      doctor,
      req.user,
    );
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete a doctor by ID' })
  @ApiParam({ name: 'id', description: 'Doctor ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Doctor deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Doctor not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can delete doctors.' })
  async deleteDoctor(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.doctorsService.deleteDoctor(id);
  }
}
