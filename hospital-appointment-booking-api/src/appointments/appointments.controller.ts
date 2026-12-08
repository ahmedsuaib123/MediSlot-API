import {Body,Controller,Get, Param,ParseIntPipe,Patch,Post,Query,Req} from '@nestjs/common';
import {ApiTags,ApiOperation,ApiResponse,ApiBearerAuth,ApiBody,ApiParam,ApiUnauthorizedResponse,ApiForbiddenResponse} from '@nestjs/swagger';
import type { Request } from 'express';
import { AppointmentsService } from './appointments.service.js';
import { BookAppointmentDto } from './dto/book-appointment.dto.js';
import {ListAppointmentsDto,ScheduleQueryDto} from './dto/list-appointments.dto.js';
import type { CurrentUser } from '../patients/patients.service.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';

type AuthenticatedRequest = Request & {
  user: CurrentUser;
};

@ApiTags('Appointments')
@ApiBearerAuth('JWT-auth')
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
  ) {}

  @Post()
  @Roles(UserRole.PATIENT)
  @ApiOperation({ summary: 'Book a new appointment' })
  @ApiBody({ type: BookAppointmentDto })
  @ApiResponse({ status: 201, description: 'Appointment booked successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid appointment information or unavailable slot.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only patients can book appointments.' })
  book(
    @Body() dto: BookAppointmentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.appointmentsService.bookAppointment(
      dto,
      req.user,
    );
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all appointments with filters and pagination' })
  @ApiResponse({ status: 200, description: 'Appointments retrieved successfully.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators can access this endpoint.' })
  list(@Query() q: ListAppointmentsDto) {
    return this.appointmentsService.listAll(q);
  }

  @Get('my')
  @Roles(UserRole.PATIENT)
  @ApiOperation({ summary: 'Get appointments of the authenticated patient' })
  @ApiResponse({ status: 200, description: 'Patient appointments retrieved successfully.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only patients can access this endpoint.' })
  my(@Req() req: AuthenticatedRequest) {
    return this.appointmentsService.getMyAppointments(
      req.user.id,
    );
  }

  @Get('schedule')
  @Roles(UserRole.DOCTOR)
  @ApiOperation({ summary: 'Get the authenticated doctor appointment schedule' })
  @ApiResponse({ status: 200, description: 'Doctor schedule retrieved successfully.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only doctors can access this endpoint.' })
  schedule(
    @Query() q: ScheduleQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.appointmentsService.getSchedule(
      req.user.id,
      q,
    );
  }

  @Get(':id')
  @Roles(
    UserRole.ADMIN,
    UserRole.DOCTOR,
    UserRole.PATIENT,
  )
  @ApiOperation({ summary: 'Get an appointment by ID' })
  @ApiParam({ name: 'id', description: 'Appointment ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Appointment retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Appointment not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Access denied.' })
  getAppointment(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.appointmentsService.getAppointmentById(
      id,
      req.user,
    );
  }

  @Patch(':id/cancel')
  @Roles(
    UserRole.ADMIN,
    UserRole.DOCTOR,
    UserRole.PATIENT,
  )
  @ApiOperation({ summary: 'Cancel an appointment' })
  @ApiParam({ name: 'id', description: 'Appointment ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Appointment cancelled successfully.' })
  @ApiResponse({ status: 400, description: 'Appointment cannot be cancelled.' })
  @ApiResponse({ status: 404, description: 'Appointment not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Access denied.' })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.appointmentsService.cancelAppointment(
      id,
      req.user,
    );
  }

  @Patch(':id/complete')
  @Roles(UserRole.ADMIN, UserRole.DOCTOR)
  @ApiOperation({ summary: 'Mark an appointment as completed' })
  @ApiParam({ name: 'id', description: 'Appointment ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Appointment marked as completed successfully.' })
  @ApiResponse({ status: 400, description: 'Appointment cannot be completed.' })
  @ApiResponse({ status: 404, description: 'Appointment not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only administrators or doctors can complete appointments.' })
  complete(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.appointmentsService.completeAppointment(
      id,
      req.user,
    );
  }

  @Patch(':id/no-show')
  @Roles(UserRole.DOCTOR)
  @ApiOperation({ summary: 'Mark an appointment as no-show' })
  @ApiParam({ name: 'id', description: 'Appointment ID', example: 1 })
  @ApiResponse({ status: 200, description: 'Appointment marked as no-show successfully.' })
  @ApiResponse({ status: 400, description: 'Appointment cannot be marked as no-show.' })
  @ApiResponse({ status: 404, description: 'Appointment not found.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  @ApiForbiddenResponse({ description: 'Only doctors can mark appointments as no-show.' })
  noShow(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.appointmentsService.markNoShow(
      id,
      req.user,
    );
  }
}
