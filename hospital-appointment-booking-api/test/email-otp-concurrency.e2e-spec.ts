
import { HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { EmailService } from '../src/email/email.service.js';
import {
  EmailOtp,
  OtpPurpose,
} from '../src/email/entities/email-otp.entity.js';

describe('Email OTP Concurrency (PostgreSQL)', () => {
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let emailService: EmailService;

  const testEmail = `otp-concurrency-${Date.now()}@example.com`;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    dataSource = moduleRef.get(DataSource);
    emailService = moduleRef.get(EmailService, {
      strict: false,
    });

    vi.spyOn(emailService, 'sendEmail').mockResolvedValue(undefined);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.getRepository(EmailOtp).delete({
        email: testEmail,
      });
    }

    await moduleRef?.close();
  });

  it('should allow only one simultaneous OTP request for the same email and purpose', async () => {
    const results = await Promise.allSettled([
      emailService.generateAndSendOtp(
        testEmail,
        OtpPurpose.EMAIL_VERIFICATION,
      ),
      emailService.generateAndSendOtp(
        testEmail,
        OtpPurpose.EMAIL_VERIFICATION,
      ),
    ]);

    const successfulRequests = results.filter(
      (result) => result.status === 'fulfilled',
    );

    const rejectedRequests = results.filter(
      (result) => result.status === 'rejected',
    );

    expect(successfulRequests).toHaveLength(1);
    expect(rejectedRequests).toHaveLength(1);

    if (rejectedRequests[0].status === 'rejected') {
      expect(rejectedRequests[0].reason).toBeInstanceOf(
        HttpException,
      );

      expect(rejectedRequests[0].reason.getStatus()).toBe(429);
    }

    const otpRecords = await dataSource
      .getRepository(EmailOtp)
      .find({
        where: {
          email: testEmail,
          purpose: OtpPurpose.EMAIL_VERIFICATION,
        },
      });

    expect(otpRecords).toHaveLength(1);
    expect(emailService.sendEmail).toHaveBeenCalledOnce();
  });
});
