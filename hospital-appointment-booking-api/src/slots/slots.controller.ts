import {Controller,Post,Body,Get,ParseIntPipe,Param,Patch,Delete,Req} from '@nestjs/common';
import {ApiTags,ApiOperation,ApiResponse,ApiBearerAuth,ApiBody,ApiParam,ApiUnauthorizedResponse,ApiForbiddenResponse} from '@nestjs/swagger';
import type { Request } from 'express';

import { SlotsService } from './slots.service.js';
import { CreateSlotDto } from './dtos/create-slot.dto.js';
import { UpdateSlotDto } from './dtos/update-slot.dto.js';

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

@ApiTags('Slots')
@Controller('slots')
export class SlotsController {
  constructor(private readonly slotsService: SlotsService) {}

  @Roles(UserRole.ADMIN, UserRole.DOCTOR)
  @Post('create-slot')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a new appointment slot' })
  @ApiBody({ type: CreateSlotDto })
  @ApiResponse({ status: 201, description: 'Appointment slot created successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid slot information.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators and doctors can create slots.' })
  async createSlot(
    @Body() slot: CreateSlotDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.slotsService.createSlot(slot, req.user);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get all appointment slots' })
  @ApiResponse({ status: 200, description: 'All appointment slots retrieved successfully.' })
  async getAllSlots() {
    return this.slotsService.getAllSlots();
  }

  @Public()
  @Get('booked')
  @ApiOperation({ summary: 'Get all booked appointment slots' })
  @ApiResponse({ status: 200, description: 'Booked slots retrieved successfully.' })
  async getAllBookedSlots() {
    return this.slotsService.getAllBookedSlots();
  }

  @Public()
  @Get('available')
  @ApiOperation({ summary: 'Get all available appointment slots' })
  @ApiResponse({ status: 200, description: 'Available slots retrieved successfully.' })
  async getAllAvailableSlots() {
    return this.slotsService.getAllAvailableSlots();
  }

  @Roles(UserRole.ADMIN)
  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get an appointment slot by ID' })
  @ApiParam({ name: 'id', description: 'Slot ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Slot retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Slot not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can access this endpoint.' })
  async getSlotById(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.slotsService.getSlotById(id);
  }

  @Roles(UserRole.ADMIN)
  @Get('doctor/:doctorId')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get all slots belonging to a doctor' })
  @ApiParam({ name: 'doctorId', description: 'Doctor ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Doctor slots retrieved successfully.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can access this endpoint.' })
  async getSlotsByDoctorId(
    @Param('doctorId', ParseIntPipe) doctorId: number,
  ) {
    return this.slotsService.getSlotsByDoctorId(doctorId);
  }

  @Public()
  @Get('doctor/:doctorId/available')
  @ApiOperation({ summary: 'Get available slots for a specific doctor' })
  @ApiParam({ name: 'doctorId', description: 'Doctor ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Available doctor slots retrieved successfully.' })
  async getAvailableSlotsByDoctorId(
    @Param('doctorId', ParseIntPipe) doctorId: number,
  ) {
    return this.slotsService.getAvailableSlotsByDoctorId(doctorId);
  }

  @Public()
  @Get('doctor/:doctorId/booked')
  @ApiOperation({ summary: 'Get booked slots for a specific doctor' })
  @ApiParam({ name: 'doctorId', description: 'Doctor ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Booked doctor slots retrieved successfully.' })
  async getBookedSlotsByDoctorId(
    @Param('doctorId', ParseIntPipe) doctorId: number,
  ) {
    return this.slotsService.getBookedSlotsByDoctorId(doctorId);
  }

  @Roles(UserRole.ADMIN, UserRole.DOCTOR)
  @Patch(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update an appointment slot' })
  @ApiParam({ name: 'id', description: 'Slot ID', example: 1 })
  @ApiBody({ type: UpdateSlotDto })
  @ApiResponse({ status: 200, description: 'Appointment slot updated successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid slot information.' })
  @ApiResponse({ status: 404, description: 'Slot not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators and doctors can update slots.' })
  async updateSlot(
    @Param('id', ParseIntPipe) id: number,
    @Body() slot: UpdateSlotDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.slotsService.updateSlot(id, slot, req.user);
  }

  @Roles(UserRole.ADMIN, UserRole.DOCTOR)
  @Delete(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete an appointment slot' })
  @ApiParam({ name: 'id', description: 'Slot ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Appointment slot deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Slot not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators and doctors can delete slots.' })
  async deleteSlot(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.slotsService.deleteSlot(id, req.user);
  }
}
