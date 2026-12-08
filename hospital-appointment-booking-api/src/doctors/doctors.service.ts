import {Injectable,BadRequestException,NotFoundException,ConflictException,ForbiddenException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {DataSource,Repository, ILike,QueryFailedError} from 'typeorm';

import * as bcrypt from 'bcrypt';
import { Doctors } from './entities/doctors.entity.js';
import { CreateDoctorDto } from './dtos/create-doctor.dto.js';
import { UpdateDoctorDto } from './dtos/update-doctor.dto.js';
import { UserRole, Users } from '../users/entities/users.entity.js';
import { Slots } from '../slots/entities/slots.entity.js';
import { EmailService } from '../email/email.service.js';
import { OtpPurpose } from '../email/entities/email-otp.entity.js';

type AuthenticatedUser = {
  id: number;
  email: string;
  role: UserRole;
};

@Injectable()
export class DoctorsService {
  constructor(
    @InjectRepository(Doctors)
    private readonly doctorRepo: Repository<Doctors>,

    @InjectRepository(Users)
    private readonly userRepo: Repository<Users>,

    private readonly dataSource: DataSource,
    private readonly emailService: EmailService,
  ) {}

  async createDoctor(doctor: CreateDoctorDto) {
    const existingUser = await this.userRepo.findOne({
      where: { email: doctor.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(doctor.password, 10);

    const result = await this.dataSource
      .transaction(async (manager) => {
        const userRepo = manager.getRepository(Users);
        const doctorRepo = manager.getRepository(Doctors);

        const newUser = userRepo.create({
          fullname: doctor.fullname,
          email: doctor.email,
          contact: doctor.contact,
          age: doctor.age,
          gender: doctor.gender,
          bloodgroup: doctor.bloodgroup,
          password_hash: hashedPassword,
          role: UserRole.DOCTOR,
          isActive: true,
          isEmailVerified: false,
        });

        const savedUser = await userRepo.save(newUser);

        const newDoctor = doctorRepo.create({
          specialization: doctor.specialization,
          consultationFee: doctor.consultationFee,
          experienceYear: doctor.experienceYear,
          user: savedUser,
        });

        const savedDoctor = await doctorRepo.save(newDoctor);

        return {
          message:
            'Doctor Created Successfully. Email verification is required.',
          data: {
            user: {
              userid: savedUser.userid,
              fullname: savedUser.fullname,
              email: savedUser.email,
              contact: savedUser.contact,
              role: savedUser.role,
              isActive: savedUser.isActive,
              isEmailVerified: savedUser.isEmailVerified,
            },
            doctor: {
              doctorid: savedDoctor.doctorid,
              specialization: savedDoctor.specialization,
              consultationFee: Number(savedDoctor.consultationFee),
              experienceYear: savedDoctor.experienceYear,
            },
          },
        };
      })
      .catch((error: unknown) => {
        if (error instanceof QueryFailedError) {
          const driverError = error.driverError as {
            code?: string;
          };

          if (driverError.code === '23505') {
            throw new ConflictException('Email already registered');
          }
        }

        throw error;
      });

    await this.emailService.generateAndSendOtp(
      result.data.user.email,
      OtpPurpose.EMAIL_VERIFICATION,
    );

    return result;
  }

  async getAllDoctors() {
    const doctors = await this.doctorRepo.find({
      where: {
        user: {
          role: UserRole.DOCTOR,
          isActive: true,
          isEmailVerified: true,
        },
      },
      relations: {
        user: true,
      },
      select: {
        doctorid: true,
        specialization: true,
        consultationFee: true,
        experienceYear: true,
        user: {
          userid: true,
          fullname: true,
        },
      },
    });

    return doctors.map((doctor) => ({
      doctorid: doctor.doctorid,
      userid: doctor.user.userid,
      fullname: doctor.user.fullname,
      specialization: doctor.specialization,
      consultationFee: Number(doctor.consultationFee),
      experienceYear: doctor.experienceYear,
    }));
  }

  async getDoctorById(id: number): Promise<Doctors> {
    const doctor = await this.doctorRepo.findOne({
      where: {
        doctorid: id,
        user: {
          role: UserRole.DOCTOR,
        },
      },
      relations: {
        user: true,
      },
      select: {
        doctorid: true,
        specialization: true,
        consultationFee: true,
        experienceYear: true,
        created_at: true,
        updated_at: true,
        user: {
          userid: true,
          fullname: true,
          email: true,
          contact: true,
          isActive: true,
          isEmailVerified: true,
        },
      },
    });

    if (!doctor) {
      throw new NotFoundException('Doctor Not Found');
    }

    return doctor;
  }

  async getDoctorByName(name: string) {
    const doctors = await this.doctorRepo.find({
      where: {
        user: {
          fullname: ILike(`%${name}%`),
          role: UserRole.DOCTOR,
          isActive: true,
          isEmailVerified: true,
        },
      },
      relations: {
        user: true,
      },
      select: {
        doctorid: true,
        specialization: true,
        consultationFee: true,
        experienceYear: true,
        user: {
          userid: true,
          fullname: true,
        },
      },
    });

    return doctors.map((doctor) => ({
      doctorid: doctor.doctorid,
      userid: doctor.user.userid,
      fullname: doctor.user.fullname,
      specialization: doctor.specialization,
      consultationFee: Number(doctor.consultationFee),
      experienceYear: doctor.experienceYear,
    }));
  }

  async getDoctorBySpecialization(specialization: string) {
    const doctors = await this.doctorRepo.find({
      where: {
        specialization: ILike(`%${specialization}%`),
        user: {
          role: UserRole.DOCTOR,
          isActive: true,
          isEmailVerified: true,
        },
      },
      relations: {
        user: true,
      },
      select: {
        doctorid: true,
        specialization: true,
        consultationFee: true,
        experienceYear: true,
        user: {
          userid: true,
          fullname: true,
        },
      },
    });

    return doctors.map((doctor) => ({
      doctorid: doctor.doctorid,
      userid: doctor.user.userid,
      fullname: doctor.user.fullname,
      specialization: doctor.specialization,
      consultationFee: Number(doctor.consultationFee),
      experienceYear: doctor.experienceYear,
    }));
  }

  async updateDoctor(
    id: number,
    doctor: UpdateDoctorDto,
    currentUser: AuthenticatedUser,
  ) {
    if (Object.keys(doctor).length === 0) {
      throw new BadRequestException(
        'At least one field is required for update',
      );
    }

    const existingDoctor = await this.doctorRepo.findOne({
      where: { doctorid: id },
      relations: { user: true },
    });

    if (!existingDoctor) {
      throw new NotFoundException('Doctor Not Found');
    }

    if (currentUser.role === UserRole.DOCTOR) {
      if (existingDoctor.user.userid !== currentUser.id) {
        throw new ForbiddenException(
          'You Cannot Update Another Doctor Profile',
        );
      }
    } else if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'You Are Not Allowed To Update Doctor Profiles',
      );
    }

    if (doctor.specialization !== undefined) {
      existingDoctor.specialization = doctor.specialization;
    }

    if (doctor.consultationFee !== undefined) {
      existingDoctor.consultationFee = doctor.consultationFee;
    }

    if (doctor.experienceYear !== undefined) {
      existingDoctor.experienceYear = doctor.experienceYear;
    }

    const updatedDoctor = await this.doctorRepo.save(existingDoctor);

    return {
      message: 'Doctor Updated Successfully',
      data: {
        doctorid: updatedDoctor.doctorid,
        specialization: updatedDoctor.specialization,
        consultationFee: Number(updatedDoctor.consultationFee),
        experienceYear: updatedDoctor.experienceYear,
      },
    };
  }

  async deleteDoctor(id: number) {
    return this.dataSource.transaction(async (manager) => {
      const doctorRepo = manager.getRepository(Doctors);
      const slotRepo = manager.getRepository(Slots);
      const userRepo = manager.getRepository(Users);

      const doctor = await doctorRepo.findOne({
        where: { doctorid: id },
        relations: { user: true },
      });

      if (!doctor) {
        throw new NotFoundException('Doctor Not Found');
      }

      const slotCount = await slotRepo.count({
        where: {
          doctor: { doctorid: id },
        },
      });

      if (slotCount > 0) {
        throw new ConflictException(
          'Doctor Cannot Be Deleted Because Slots Exist. Preserve Existing Slot and Appointment Records.',
        );
      }

      doctor.user.isActive = false;
      doctor.user.deactivatedAt = new Date();

      await userRepo.save(doctor.user);
      await doctorRepo.remove(doctor);

      return {
        message: 'Doctor Profile Deleted Successfully',
        data: {
          doctorid: id,
          userDeactivated: true,
        },
      };
    });
  }
}
