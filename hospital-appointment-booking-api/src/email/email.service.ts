
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Resend } from 'resend';

import {
  EntityManager,
  IsNull,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { randomInt } from 'crypto';
import * as bcrypt from 'bcrypt';

import {
  EmailOtp,
  OtpPurpose,
} from './entities/email-otp.entity.js';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  private readonly resend: Resend;
  private readonly from: string;

  private readonly otpExpiryMinutes = 5;
  private readonly resendCooldownSeconds = 60;
  private readonly maxOtpAttempts = 5;
  private readonly maxRequests15Minutes = 3;
  private readonly maxRequests24Hours = 10;

  constructor(
    configService: ConfigService,

    @InjectRepository(EmailOtp)
    private readonly otpRepo: Repository<EmailOtp>,
  ) {
    const apiKey = configService.get<string>('RESEND_API_KEY');

    const fromEmail =
      configService.get<string>('RESEND_FROM_EMAIL') ??
      'MediSlot <onboarding@resend.dev>';

    if (!apiKey) {
      this.logger.error('Resend API key is missing.');

      throw new InternalServerErrorException(
        'Email configuration is incomplete.',
      );
    }

    this.resend = new Resend(apiKey);
    this.from = fromEmail;
  }

  // Verify Resend API access
  async verifyConnection() {
    try {
      const { data, error } = await this.resend.domains.list();

      if (error) {
        this.logger.error(
          `Resend verification failed: ${error.message}`,
        );

        throw new Error(error.message);
      }

      this.logger.log(
        `Resend API connection verified. Domains found: ${
          data?.data?.length ?? 0
        }`,
      );

      return {
        message: 'Resend API connection successful.',
      };
    } catch (error: any) {
      this.logger.error(
        `Resend connection check failed: ${
          error?.message ?? 'Unknown error'
        }`,
      );

      throw new InternalServerErrorException(
        'Unable to verify email service connection.',
      );
    }
  }

  // Send email through Resend
  async sendEmail(
    to: string,
    subject: string,
    html: string,
  ) {
    try {
      const { data, error } = await this.resend.emails.send({
        from: this.from,
        to: [to],
        subject,
        html,
      });

      if (error) {
        this.logger.error(
          `Resend API rejected email: ${error.name} - ${error.message}`,
        );

        throw new Error(
          `${error.name}: ${error.message}`,
        );
      }

      this.logger.log(
        `Email accepted by Resend. Message ID: ${
          data?.id ?? 'unknown'
        }`,
      );

      return data;
    } catch (error: any) {
      this.logger.error(
        `Email sending failed: ${
          error?.message ?? 'Unknown error'
        }`,
      );

      throw new InternalServerErrorException(
        'Unable to send email. Please try again later.',
      );
    }
  }

  // Generate and send OTP
  async generateAndSendOtp(
    email: string,
    purpose: OtpPurpose,
  ) {
    const otp = randomInt(100000, 1000000).toString();

    const otpHash = await bcrypt.hash(otp, 10);

    const now = new Date();

    const savedOtp = await this.otpRepo.manager.transaction(
      async (manager) => {
        await manager.query(
          'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
          [`${email}:${purpose}`],
        );

        const otpRepository = manager.getRepository(EmailOtp);

        const latestOtp = await otpRepository.findOne({
          where: {
            email,
            purpose,
          },
          order: {
            created_at: 'DESC',
          },
        });

        if (latestOtp) {
          const elapsedSeconds =
            (now.getTime() -
              latestOtp.created_at.getTime()) / 1000;

          if (
            elapsedSeconds < this.resendCooldownSeconds
          ) {
            throw new HttpException(
              'Please wait before requesting another OTP.',
              HttpStatus.TOO_MANY_REQUESTS,
            );
          }
        }

        const fifteenMinutesAgo = new Date(
          now.getTime() - 15 * 60 * 1000,
        );

        const twentyFourHoursAgo = new Date(
          now.getTime() - 24 * 60 * 60 * 1000,
        );

        const requests15Minutes =
          await otpRepository.count({
            where: {
              email,
              purpose,
              created_at: this.createDateCondition(
                fifteenMinutesAgo,
              ),
            },
          });

        if (
          requests15Minutes >= this.maxRequests15Minutes
        ) {
          throw new HttpException(
            'OTP request limit reached. Please try again later.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }

        const requests24Hours =
          await otpRepository.count({
            where: {
              email,
              purpose,
              created_at: this.createDateCondition(
                twentyFourHoursAgo,
              ),
            },
          });

        if (
          requests24Hours >= this.maxRequests24Hours
        ) {
          throw new HttpException(
            'Daily OTP request limit reached. Please try again tomorrow.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }

        const otpRecord = otpRepository.create({
          email,
          otp_hash: otpHash,
          purpose,
          expires_at: new Date(
            now.getTime() +
              this.otpExpiryMinutes * 60 * 1000,
          ),
          attempts: 0,
          used_at: null,
        });

        return otpRepository.save(otpRecord);
      },
    );

    const subject =
      purpose === OtpPurpose.EMAIL_VERIFICATION
        ? 'MediSlot Email Verification'
        : 'MediSlot Password Reset';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2 style="color: #2563eb;">MediSlot</h2>

        <p>Your verification code is:</p>

        <h1 style="letter-spacing: 8px; color: #2563eb;">
          ${otp}
        </h1>

        <p>This OTP will expire in ${this.otpExpiryMinutes} minutes.</p>

        <p>Please do not share this code with anyone.</p>

        <p>Thank you,<br>MediSlot Team</p>
      </div>
    `;

    try {
      await this.sendEmail(email, subject, html);
    } catch (error) {
      await this.otpRepo.delete(savedOtp.id);
      throw error;
    }

    return {
      message: 'OTP sent successfully.',
    };
  }

  private createDateCondition(date: Date) {
    return MoreThanOrEqual(date);
  }

  // Verify OTP
  async verifyOtp(
    email: string,
    otp: string,
    purpose: OtpPurpose,
  ) {
    const result = await this.otpRepo.manager.transaction(
      async (manager) => {
        return this.verifyOtpInTransaction(
          manager,
          email,
          otp,
          purpose,
        );
      },
    );

    if (result) {
      throw new BadRequestException(result);
    }

    return true;
  }

  // Verify OTP inside an existing transaction
  async verifyOtpInTransaction(
    manager: EntityManager,
    email: string,
    otp: string,
    purpose: OtpPurpose,
  ): Promise<string | null> {
    const otpRepository = manager.getRepository(EmailOtp);

    const otpRecord = await otpRepository.findOne({
      where: {
        email,
        purpose,
        used_at: IsNull(),
      },
      order: {
        created_at: 'DESC',
      },
      lock: {
        mode: 'pessimistic_write',
      },
    });

    if (!otpRecord) {
      return 'Invalid or expired OTP.';
    }

    if (
      otpRecord.expires_at.getTime() <= Date.now()
    ) {
      return 'Invalid or expired OTP.';
    }

    if (otpRecord.attempts >= this.maxOtpAttempts) {
      return 'Too many incorrect OTP attempts. Please request a new OTP.';
    }

    const isMatch = await bcrypt.compare(
      otp,
      otpRecord.otp_hash,
    );

    if (!isMatch) {
      otpRecord.attempts += 1;

      await otpRepository.save(otpRecord);

      return 'Invalid OTP.';
    }

    otpRecord.used_at = new Date();

    await otpRepository.save(otpRecord);

    return null;
  }
}
