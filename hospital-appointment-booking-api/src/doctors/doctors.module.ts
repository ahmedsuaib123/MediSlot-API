import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DoctorsService } from './doctors.service.js';
import { DoctorsController } from './doctors.controller.js';
import { Doctors } from './entities/doctors.entity.js';
import { Users } from '../users/entities/users.entity.js';
import { Slots } from '../slots/entities/slots.entity.js';
import { UsersModule } from '../users/users.module.js';
import { EmailModule } from '../email/email.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Doctors,
      Users,
      Slots,
    ]),
    UsersModule,
    EmailModule,
  ],
  controllers: [DoctorsController],
  providers: [DoctorsService],
  exports: [DoctorsService],
})
export class DoctorsModule {}
