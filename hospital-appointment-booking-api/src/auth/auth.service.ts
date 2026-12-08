<<<<<<< HEAD
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
=======
import {BadRequestException,ConflictException,Injectable,NotFoundException,UnauthorizedException} from '@nestjs/common';
>>>>>>> d974462 (Updated)
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
<<<<<<< HEAD
import { UserRole, Users } from '../users/entities/users.entity.js';
import { Patients } from '../patients/entities/patients.entity.js';
import { RegisterDto } from './dtos/register.dto.js';
import { LoginDto } from './dtos/login.dto.js';
=======

import {
  UserRole,
  Users,
} from '../users/entities/users.entity.js';

import { Patients } from '../patients/entities/patients.entity.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';

import { RegisterDto } from './dtos/register.dto.js';
import { RegisterDoctorDto } from './dtos/register-doctor.dto.js';
import { LoginDto } from './dtos/login.dto.js';
import { ForgotPasswordDto } from './dtos/forgot-password.dto.js';
import { ResetPasswordDto } from './dtos/reset-password.dto.js';

import { EmailService } from '../email/email.service.js';
import { OtpPurpose } from '../email/entities/email-otp.entity.js';
>>>>>>> d974462 (Updated)

@Injectable()
export class AuthService {
  constructor(
<<<<<<< HEAD
    @InjectRepository(Users) private readonly userRepo: Repository<Users>,
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
  ) {}

  
  async register(dto: RegisterDto) {
    const hashPass = await bcrypt.hash(dto.password, 10);

    try {
      return await this.dataSource.transaction(async (manager) => {
=======
    @InjectRepository(Users)
    private readonly userRepo: Repository<Users>,
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  async register(dto: RegisterDto) {
    const hash = await bcrypt.hash(dto.password, 10);

    try {
      const result = await this.dataSource.transaction(async (manager) => {
>>>>>>> d974462 (Updated)
        const user = await manager.save(
          manager.create(Users, {
            fullname: dto.fullName,
            email: dto.email,
            contact: dto.contact,
            age: dto.age,
            gender: dto.gender,
<<<<<<< HEAD
            bloodgroup: dto.bloodGroup, // FIX: entity column is "bloodgroup" (all lowercase)
            role: UserRole.PATIENT,
            password_hash: hashPass,
=======
            bloodgroup: dto.bloodGroup,
            role: UserRole.PATIENT,
            password_hash: hash,
            isActive: true,
            isEmailVerified: false,
>>>>>>> d974462 (Updated)
          }),
        );

        const patient = await manager.save(
          manager.create(Patients, {
<<<<<<< HEAD
            user: user,
=======
            user,
>>>>>>> d974462 (Updated)
            bloodGroup: dto.bloodGroup,
            address: dto.address,
            emergencyContact: dto.emergencyContact,
          }),
        );
<<<<<<< HEAD

        return {
          userId: user.userid,
          patientId: patient.patientid,
          email: user.email,
        };
      });
    } catch (err: any) {
      if (err?.driverError?.code === '23505') {
        throw new ConflictException('Email already registered');
      }
      throw err;
    }
  }

  // Same flow as sir's login(): find user -> bcrypt.compare -> jwtService.sign(payload)
  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const matchPass = await bcrypt.compare(dto.password, user.password_hash);
    if (!matchPass) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = { id: user.userid, email: user.email, role: user.role };
    return { accessToken: this.jwtService.sign(payload) };
  }

  async me(id: number) {
    const user = await this.userRepo.findOne({ where: { userid: id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password_hash: _hash, ...account } = user;

    let profile: Patients | null = null;
    if (user.role === UserRole.PATIENT) {
      profile = await this.dataSource.getRepository(Patients).findOne({
        where: { user: { userid: id } },
      });
    }

    return { account, profile };
  }
}
=======

        return {
          userId: user.userid,
          patientId: patient.patientid,
          email: user.email,
          role: user.role,
        };
      });

      await this.emailService.generateAndSendOtp(
        result.email,
        OtpPurpose.EMAIL_VERIFICATION,
      );

      return {
        message:
          'Registration successful. Please verify your email using the OTP we sent you.',
        data: result,
      };
    } catch (err: any) {
      const code = err?.driverError?.code;

      if (code === '23505') {
        throw new ConflictException('Email already registered');
      }

      throw err;
    }
  }

  async registerDoctor(dto: RegisterDoctorDto) {
    const hash = await bcrypt.hash(dto.password, 10);

    try {
      const result = await this.dataSource.transaction(async (manager) => {
        const existingUser = await manager.findOne(Users, {
          where: { email: dto.email },
        });

        if (existingUser) {
          throw new ConflictException('Email already registered');
        }

        const user = manager.create(Users, {
          fullname: dto.fullName,
          email: dto.email,
          contact: dto.contact,
          age: dto.age,
          gender: dto.gender,
          bloodgroup: dto.bloodGroup,
          role: UserRole.DOCTOR,
          password_hash: hash,
          isActive: false,
          isEmailVerified: false,
        });

        const savedUser = await manager.save(Users, user);

        const doctor = manager.create(Doctors, {
          user: savedUser,
          specialization: dto.specialization,
          consultationFee: dto.consultationFee,
          experienceYear: dto.experienceYear,
        });

        const savedDoctor = await manager.save(Doctors, doctor);

        return {
          userId: savedUser.userid,
          doctorId: savedDoctor.doctorid,
          email: savedUser.email,
          role: savedUser.role,
          isActive: savedUser.isActive,
          isEmailVerified: savedUser.isEmailVerified,
        };
      });

      await this.emailService.generateAndSendOtp(
        result.email,
        OtpPurpose.EMAIL_VERIFICATION,
      );

      return {
        message:
          'Doctor registration successful. Verify your email first. Your account will remain pending until admin approval.',
        data: result,
      };
    } catch (err: any) {
      const code = err?.driverError?.code;

      if (err instanceof ConflictException) {
        throw err;
      }

      if (code === '23505') {
        throw new ConflictException('Email already registered');
      }

      throw err;
    }
  }

  async verifyEmail(email: string, otp: string) {
    const result = await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(Users, {
        where: { email },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!user) {
        return {
          error: 'Invalid email or OTP.',
        };
      }

      if (user.isEmailVerified) {
        return {
          conflict: 'Email is already verified.',
        };
      }

      const otpError = await this.emailService.verifyOtpInTransaction(
        manager,
        email,
        otp,
        OtpPurpose.EMAIL_VERIFICATION,
      );

      if (otpError) {
        return {
          error: otpError,
        };
      }

      user.isEmailVerified = true;

      await manager.save(Users, user);

      return {
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      };
    });

    if ('conflict' in result) {
      throw new ConflictException(result.conflict);
    }

    if ('error' in result) {
      throw new BadRequestException(result.error);
    }

    return {
      message: 'Email verified successfully.',
      ...result,
    };
  }

  async resendVerificationOtp(email: string) {
    const user = await this.userRepo.findOne({
      where: { email },
    });

    if (!user) {
      throw new BadRequestException(
        'Unable to process this email address.',
      );
    }

    if (user.isEmailVerified) {
      throw new ConflictException('Email is already verified.');
    }

    await this.emailService.generateAndSendOtp(
      email,
      OtpPurpose.EMAIL_VERIFICATION,
    );

    return {
      message: 'A new verification OTP has been sent to your email.',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email },
    });

    if (user) {
      await this.emailService.generateAndSendOtp(
        user.email,
        OtpPurpose.PASSWORD_RESET,
      );
    }

    return {
      message:
        'If an account exists with this email, a password reset OTP has been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const result = await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(Users, {
        where: { email: dto.email },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!user) {
        return 'Invalid email or OTP.';
      }

      const otpError =
        await this.emailService.verifyOtpInTransaction(
          manager,
          dto.email,
          dto.otp,
          OtpPurpose.PASSWORD_RESET,
        );

      if (otpError) {
        return otpError;
      }

      user.password_hash = await bcrypt.hash(
        dto.newPassword,
        10,
      );

      user.tokenVersion += 1;

      await manager.save(Users, user);

      return null;
    });

    if (result) {
      throw new BadRequestException(result);
    }

    return {
      message:
        'Password reset successfully. All previous sessions have been invalidated. Please log in again.',
    };
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const isMatch = await bcrypt.compare(
      dto.password,
      user.password_hash,
    );

    if (!isMatch) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    if (!user.isEmailVerified) {
      throw new UnauthorizedException(
        'Please verify your email before logging in.',
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Your account is inactive or awaiting admin approval.',
      );
    }

    const payload = {
      id: user.userid,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    return {
      accessToken: this.jwtService.sign(payload),
    };
  }

  async me(id: number) {
    const user = await this.userRepo.findOne({
      where: {
        userid: id,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const {
      password_hash: _hash,
      tokenVersion: _tokenVersion,
      ...account
    } = user;

    let profile: Patients | Doctors | null = null;

    if (user.role === UserRole.PATIENT) {
      profile = await this.dataSource
        .getRepository(Patients)
        .findOne({
          where: {
            user: {
              userid: id,
            },
          },
        });
    } else if (user.role === UserRole.DOCTOR) {
      profile = await this.dataSource
        .getRepository(Doctors)
        .findOne({
          where: {
            user: {
              userid: id,
            },
          },
        });
    }

    return {
      account,
      profile,
    };
  }
}
>>>>>>> d974462 (Updated)
