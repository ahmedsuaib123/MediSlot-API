import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailService } from './email.service.js';
import { EmailController } from './email.controller.js';
import { EmailOtp } from './entities/email-otp.entity.js';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([EmailOtp]),
  ],
  controllers: [EmailController],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
