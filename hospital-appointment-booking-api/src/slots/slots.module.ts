import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SlotsController } from './slots.controller.js';
import { SlotsService } from './slots.service.js';
import { Slots } from './entities/slots.entity.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';
import { Appointments } from '../appointments/entities/appointments.entity.js';
import { DoctorsModule } from '../doctors/doctors.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Slots, Doctors, Appointments]),
    DoctorsModule,
  ],
  controllers: [SlotsController],
  providers: [SlotsService],
  exports: [SlotsService],
})
export class SlotsModule {}
