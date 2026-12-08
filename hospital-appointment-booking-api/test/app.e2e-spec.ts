
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import { vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';

import { AppModule } from './../src/app.module.js';
import { Users, UserRole } from './../src/users/entities/users.entity.js';
import { Patients } from './../src/patients/entities/patients.entity.js';
import { Doctors } from './../src/doctors/entities/doctors.entity.js';
import { EmailService } from './../src/email/email.service.js';
import {
  EmailOtp,
  OtpPurpose,
} from './../src/email/entities/email-otp.entity.js';

describe('MediSlot API (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let userRepo: Repository<Users>;
  let patientRepo: Repository<Patients>;
  let doctorRepo: Repository<Doctors>;
  let otpRepo: Repository<EmailOtp>;
  let emailService: EmailService;

  const createdUserIds: number[] = [];
  const createdEmails: string[] = [];
  const capturedOtps = new Map<string, string>();

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();

    jwtService = app.get(JwtService);

    userRepo = app.get<Repository<Users>>(
      getRepositoryToken(Users),
    );

    patientRepo = app.get<Repository<Patients>>(
      getRepositoryToken(Patients),
    );

    doctorRepo = app.get<Repository<Doctors>>(
      getRepositoryToken(Doctors),
    );

    otpRepo = app.get<Repository<EmailOtp>>(
      getRepositoryToken(EmailOtp),
    );

    emailService = app.get(EmailService);

    vi.spyOn(emailService, 'sendEmail').mockImplementation(
      async (to, _subject, html) => {
        const match = html.match(/\b(\d{6})\b/);

        if (match) {
          capturedOtps.set(to, match[1]);
        }
      },
    );
  });

  async function createTestUser(
    role: UserRole,
    options: {
      isActive?: boolean;
      isEmailVerified?: boolean;
    } = {},
  ) {
    const user = userRepo.create({
      fullname: `E2E ${role} User`,
      email: `e2e-${role.toLowerCase()}-${randomUUID()}@example.com`,
      contact: '01700000000',
      age: 25,
      gender: null,
      bloodgroup: null,
      role,
      password_hash: 'e2e-test-password-hash',
      isActive: options.isActive ?? true,
      isEmailVerified: options.isEmailVerified ?? true,
      deactivatedAt: options.isActive === false ? new Date() : null,
      tokenVersion: 0,
    });

    const savedUser = await userRepo.save(user);
    createdUserIds.push(savedUser.userid);

    if (role === UserRole.PATIENT) {
      await patientRepo.save(
        patientRepo.create({
          user: savedUser,
          bloodGroup: null,
          address: 'E2E patient address',
          emergencyContact: '01800000000',
        }),
      );
    }

    if (role === UserRole.DOCTOR) {
      await doctorRepo.save(
        doctorRepo.create({
          user: savedUser,
          specialization: 'Cardiology',
          consultationFee: 1500,
          experienceYear: 5,
        }),
      );
    }

    const token = jwtService.sign({
      id: savedUser.userid,
      email: savedUser.email,
      role: savedUser.role,
      tokenVersion: savedUser.tokenVersion,
    });

    return {
      user: savedUser,
      token,
    };
  }

  function createDoctorRegistrationData(email: string) {
    return {
      fullname: 'E2E Admin Created Doctor',
      email,
      contact: '01700000000',
      age: 30,
      gender: 'male',
      bloodgroup: 'A+',
      password: 'DoctorPassword123!',
      specialization: 'Cardiology',
      consultationFee: 1500,
      experienceYear: 5,
    };
  }

  describe('AppController', () => {
    it('should return the API welcome message', async () => {
      await request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect('Welcome to MediSlot Hospital Appointment Booking API!');
    });
  });

  describe('UsersController - Authentication', () => {
    it('should reject unauthenticated access to GET /users', async () => {
      await request(app.getHttpServer()).get('/users').expect(401);
    });

    it('should reject unauthenticated access to GET /users/:id', async () => {
      await request(app.getHttpServer()).get('/users/1').expect(401);
    });

    it('should reject unauthenticated access to POST /users', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .send({})
        .expect(401);
    });

    it('should reject unauthenticated access to PATCH /users/:id/activate', async () => {
      await request(app.getHttpServer())
        .patch('/users/1/activate')
        .expect(401);
    });

    it('should reject unauthenticated access to PATCH /users/:id/deactivate', async () => {
      await request(app.getHttpServer())
        .patch('/users/1/deactivate')
        .expect(401);
    });

    it('should reject unauthenticated access to PATCH /users/:id', async () => {
      await request(app.getHttpServer())
        .patch('/users/1')
        .send({})
        .expect(401);
    });

    it('should reject unauthenticated access to DELETE /users/:id', async () => {
      await request(app.getHttpServer())
        .delete('/users/1')
        .expect(401);
    });

    it('should reject unauthenticated access to GET /auth/me', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .expect(401);
    });
  });

  describe('UsersController - Role Authorization', () => {
    it('should allow ADMIN to access GET /users', async () => {
      const admin = await createTestUser(UserRole.ADMIN);

      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(200);
    });

    it('should reject PATIENT from GET /users', async () => {
      const patient = await createTestUser(UserRole.PATIENT);

      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${patient.token}`)
        .expect(403);
    });

    it('should reject DOCTOR from GET /users', async () => {
      const doctor = await createTestUser(UserRole.DOCTOR);

      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${doctor.token}`)
        .expect(403);
    });

    it('should allow PATIENT to deactivate their own account', async () => {
      const patient = await createTestUser(UserRole.PATIENT);

      await request(app.getHttpServer())
        .patch(`/users/${patient.user.userid}/deactivate`)
        .set('Authorization', `Bearer ${patient.token}`)
        .expect(200);
    });

    it('should reject PATIENT from deactivating another account', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const anotherPatient = await createTestUser(UserRole.PATIENT);

      await request(app.getHttpServer())
        .patch(`/users/${anotherPatient.user.userid}/deactivate`)
        .set('Authorization', `Bearer ${patient.token}`)
        .expect(403);
    });

    it('should reject ADMIN from deactivating their own account', async () => {
      const admin = await createTestUser(UserRole.ADMIN);

      await request(app.getHttpServer())
        .patch(`/users/${admin.user.userid}/deactivate`)
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(403);
    });

    it('should reject DOCTOR from deactivating accounts', async () => {
      const doctor = await createTestUser(UserRole.DOCTOR);
      const patient = await createTestUser(UserRole.PATIENT);

      await request(app.getHttpServer())
        .patch(`/users/${patient.user.userid}/deactivate`)
        .set('Authorization', `Bearer ${doctor.token}`)
        .expect(403);
    });

    it('should reject DOCTOR from activating accounts', async () => {
      const doctor = await createTestUser(UserRole.DOCTOR);
      const patient = await createTestUser(UserRole.PATIENT);

      await request(app.getHttpServer())
        .patch(`/users/${patient.user.userid}/activate`)
        .set('Authorization', `Bearer ${doctor.token}`)
        .expect(403);
    });
  });

  describe('UsersController - Doctor Account Approval', () => {
    it('should allow ADMIN to activate an inactive verified doctor', async () => {
      const admin = await createTestUser(UserRole.ADMIN);
      const doctor = await createTestUser(UserRole.DOCTOR, {
        isActive: false,
        isEmailVerified: true,
      });

      await request(app.getHttpServer())
        .patch(`/users/${doctor.user.userid}/activate`)
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(200);

      const updatedDoctor = await userRepo.findOneBy({
        userid: doctor.user.userid,
      });

      expect(updatedDoctor?.isActive).toBe(true);
      expect(updatedDoctor?.isEmailVerified).toBe(true);
      expect(updatedDoctor?.tokenVersion).toBe(1);
    });

    it('should reject ADMIN from activating an unverified doctor', async () => {
      const admin = await createTestUser(UserRole.ADMIN);
      const doctor = await createTestUser(UserRole.DOCTOR, {
        isActive: false,
        isEmailVerified: false,
      });

      await request(app.getHttpServer())
        .patch(`/users/${doctor.user.userid}/activate`)
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(400);

      const unchangedDoctor = await userRepo.findOneBy({
        userid: doctor.user.userid,
      });

      expect(unchangedDoctor?.isActive).toBe(false);
    });

    it('should reject ADMIN from activating another ADMIN', async () => {
      const admin = await createTestUser(UserRole.ADMIN);
      const anotherAdmin = await createTestUser(UserRole.ADMIN, {
        isActive: false,
        isEmailVerified: true,
      });

      await request(app.getHttpServer())
        .patch(`/users/${anotherAdmin.user.userid}/activate`)
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(403);
    });

    it('should reject an old doctor token after account activation', async () => {
      const admin = await createTestUser(UserRole.ADMIN);
      const doctor = await createTestUser(UserRole.DOCTOR, {
        isActive: false,
        isEmailVerified: true,
      });

      await request(app.getHttpServer())
        .patch(`/users/${doctor.user.userid}/activate`)
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(200);

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${doctor.token}`)
        .expect(401);
    });

    it('should allow the activated doctor to access /auth/me with a new token', async () => {
      const admin = await createTestUser(UserRole.ADMIN);
      const doctor = await createTestUser(UserRole.DOCTOR, {
        isActive: false,
        isEmailVerified: true,
      });

      await request(app.getHttpServer())
        .patch(`/users/${doctor.user.userid}/activate`)
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(200);

      const activatedDoctor = await userRepo.findOneByOrFail({
        userid: doctor.user.userid,
      });

      const newToken = jwtService.sign({
        id: activatedDoctor.userid,
        email: activatedDoctor.email,
        role: activatedDoctor.role,
        tokenVersion: activatedDoctor.tokenVersion,
      });

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${newToken}`)
        .expect(200);
    });
  });

  describe('AuthController - Patient Registration', () => {
    it('should register a patient, create profile, verify OTP and allow login', async () => {
      const email = `e2e-patient-${randomUUID()}@example.com`;
      createdEmails.push(email);

      const registrationData = {
        fullName: 'E2E Registration Patient',
        email,
        contact: '01700000000',
        password: 'Password123!',
        age: 25,
        gender: 'male',
        bloodGroup: 'A+',
        address: 'Dhaka, Bangladesh',
        emergencyContact: '01800000000',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(registrationData)
        .expect(201);

      expect(registrationResponse.body.message).toContain(
        'Registration successful',
      );

      expect(registrationResponse.body.data.email).toBe(email);
      expect(registrationResponse.body.data.role).toBe(UserRole.PATIENT);

      const userId = registrationResponse.body.data.userId;
      createdUserIds.push(userId);

      const savedUser = await userRepo.findOneByOrFail({
        userid: userId,
      });

      expect(savedUser.fullname).toBe(registrationData.fullName);
      expect(savedUser.role).toBe(UserRole.PATIENT);
      expect(savedUser.isActive).toBe(true);
      expect(savedUser.isEmailVerified).toBe(false);

      expect(savedUser.password_hash).not.toBe(registrationData.password);

      expect(
        await bcrypt.compare(
          registrationData.password,
          savedUser.password_hash,
        ),
      ).toBe(true);

      const patientProfile = await patientRepo.findOne({
        where: {
          user: {
            userid: userId,
          },
        },
        relations: {
          user: true,
        },
      });

      expect(patientProfile).toBeDefined();
      expect(patientProfile?.address).toBe(registrationData.address);
      expect(patientProfile?.emergencyContact).toBe(
        registrationData.emergencyContact,
      );

      const otpRecord = await otpRepo.findOne({
        where: {
          email,
          purpose: OtpPurpose.EMAIL_VERIFICATION,
        },
        order: {
          created_at: 'DESC',
        },
      });

      expect(otpRecord).toBeDefined();

      const otp = capturedOtps.get(email);
      expect(otp).toBeDefined();

      expect(
        await bcrypt.compare(otp!, otpRecord!.otp_hash),
      ).toBe(true);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email,
          password: registrationData.password,
        })
        .expect(401);

      const verificationResponse = await request(app.getHttpServer())
        .post('/auth/verify-email')
        .send({
          email,
          otp,
        })
        .expect(201);

      expect(verificationResponse.body.isEmailVerified).toBe(true);

      const verifiedUser = await userRepo.findOneByOrFail({
        userid: userId,
      });

      expect(verifiedUser.isEmailVerified).toBe(true);

      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email,
          password: registrationData.password,
        })
        .expect(200);

      expect(loginResponse.body.accessToken).toBeDefined();
    });

    it('should reject registration with an already registered email', async () => {
      const email = `e2e-duplicate-${randomUUID()}@example.com`;
      createdEmails.push(email);

      const registrationData = {
        fullName: 'Duplicate Test Patient',
        email,
        contact: '01700000000',
        password: 'Password123!',
        age: 25,
        gender: 'male',
        bloodGroup: 'A+',
        address: 'Dhaka, Bangladesh',
        emergencyContact: '01800000000',
      };

      await request(app.getHttpServer())
        .post('/auth/register')
        .send(registrationData)
        .expect(201);

      const savedUser = await userRepo.findOneByOrFail({
        email,
      });

      createdUserIds.push(savedUser.userid);

      await request(app.getHttpServer())
        .post('/auth/register')
        .send(registrationData)
        .expect(409);
    });

    it('should reject registration with invalid input', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          fullName: 'A',
          email: 'invalid-email',
          contact: '',
          password: '123',
          age: -5,
          gender: 'invalid',
          bloodGroup: 'INVALID',
          address: '',
          emergencyContact: '',
        })
        .expect(400);
    });
  });

  describe('AuthController - Profile Retrieval', () => {
    it('should return the patient profile from GET /auth/me', async () => {
      const patient = await createTestUser(UserRole.PATIENT);

      const response = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${patient.token}`)
        .expect(200);

      expect(response.body.account.userid).toBe(patient.user.userid);
      expect(response.body.account.role).toBe(UserRole.PATIENT);
      expect(response.body.account).not.toHaveProperty('password_hash');
      expect(response.body.account).not.toHaveProperty('tokenVersion');
      expect(response.body.profile).toBeDefined();
      expect(response.body.profile.patientid).toBeDefined();
      expect(response.body.profile.address).toBe('E2E patient address');
      expect(response.body.profile.emergencyContact).toBe('01800000000');
    });

    it('should return the doctor profile from GET /auth/me', async () => {
      const doctor = await createTestUser(UserRole.DOCTOR);

      const response = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${doctor.token}`)
        .expect(200);

      expect(response.body.account.userid).toBe(doctor.user.userid);
      expect(response.body.account.role).toBe(UserRole.DOCTOR);
      expect(response.body.account).not.toHaveProperty('password_hash');
      expect(response.body.account).not.toHaveProperty('tokenVersion');
      expect(response.body.profile).toBeDefined();
      expect(response.body.profile.doctorid).toBeDefined();
      expect(response.body.profile.specialization).toBe('Cardiology');
      expect(Number(response.body.profile.consultationFee)).toBe(1500);
      expect(response.body.profile.experienceYear).toBe(5);
    });
  });

  describe('PatientsController - Profile Updates', () => {
    it('should allow a patient to update their own address', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const profile = await patientRepo.findOneOrFail({
        where: { user: { userid: patient.user.userid } },
      });

      const response = await request(app.getHttpServer())
        .patch(`/patients/${profile.patientid}`)
        .set('Authorization', `Bearer ${patient.token}`)
        .send({ address: 'Updated E2E patient address' })
        .expect(200);

      expect(response.body.address).toBe('Updated E2E patient address');
    });

    it('should clear the address when an empty string is submitted', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const profile = await patientRepo.findOneOrFail({
        where: { user: { userid: patient.user.userid } },
      });

      const response = await request(app.getHttpServer())
        .patch(`/patients/${profile.patientid}`)
        .set('Authorization', `Bearer ${patient.token}`)
        .send({ address: '' })
        .expect(200);

      expect(response.body.address).toBeNull();

      const savedProfile = await patientRepo.findOneByOrFail({
        patientid: profile.patientid,
      });

      expect(savedProfile.address).toBeNull();
    });

    it('should clear the emergency contact when an empty string is submitted', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const profile = await patientRepo.findOneOrFail({
        where: { user: { userid: patient.user.userid } },
      });

      const response = await request(app.getHttpServer())
        .patch(`/patients/${profile.patientid}`)
        .set('Authorization', `Bearer ${patient.token}`)
        .send({ emergencyContact: '' })
        .expect(200);

      expect(response.body.emergencyContact).toBeNull();

      const savedProfile = await patientRepo.findOneByOrFail({
        patientid: profile.patientid,
      });

      expect(savedProfile.emergencyContact).toBeNull();
    });

    it('should reject a patient from updating another patient profile', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const anotherPatient = await createTestUser(UserRole.PATIENT);
      const anotherProfile = await patientRepo.findOneOrFail({
        where: { user: { userid: anotherPatient.user.userid } },
      });

      await request(app.getHttpServer())
        .patch(`/patients/${anotherProfile.patientid}`)
        .set('Authorization', `Bearer ${patient.token}`)
        .send({ address: 'Unauthorized address change' })
        .expect(403);
    });

    it('should reject null when updating an address', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const profile = await patientRepo.findOneOrFail({
        where: { user: { userid: patient.user.userid } },
      });

      await request(app.getHttpServer())
        .patch(`/patients/${profile.patientid}`)
        .set('Authorization', `Bearer ${patient.token}`)
        .send({ address: null })
        .expect(400);
    });
  });

  describe('DoctorsController - Admin Doctor Registration and OTP', () => {
    it('should reject PATIENT from creating a doctor account', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const email = `e2e-doctor-forbidden-${randomUUID()}@example.com`;

      await request(app.getHttpServer())
        .post('/doctors/create-doctor')
        .set('Authorization', `Bearer ${patient.token}`)
        .send(createDoctorRegistrationData(email))
        .expect(403);

      const savedUser = await userRepo.findOne({
        where: { email },
      });

      expect(savedUser).toBeNull();
    });

    it('should create a doctor, require OTP verification and allow login afterward', async () => {
      const admin = await createTestUser(UserRole.ADMIN);

      const email = `e2e-admin-doctor-${randomUUID()}@example.com`;
      createdEmails.push(email);

      const registrationData = createDoctorRegistrationData(email);

      const response = await request(app.getHttpServer())
        .post('/doctors/create-doctor')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(registrationData)
        .expect(201);

      expect(response.body.message).toContain(
        'Email verification is required',
      );

      expect(response.body.data.user.email).toBe(email);
      expect(response.body.data.user.role).toBe(UserRole.DOCTOR);
      expect(response.body.data.user.isActive).toBe(true);
      expect(response.body.data.user.isEmailVerified).toBe(false);

      const userId = response.body.data.user.userid;
      createdUserIds.push(userId);

      const savedUser = await userRepo.findOneByOrFail({
        userid: userId,
      });

      expect(savedUser.isActive).toBe(true);
      expect(savedUser.isEmailVerified).toBe(false);

      expect(
        await bcrypt.compare(
          registrationData.password,
          savedUser.password_hash,
        ),
      ).toBe(true);

      const doctorProfile = await doctorRepo.findOne({
        where: {
          user: {
            userid: userId,
          },
        },
        relations: {
          user: true,
        },
      });

      expect(doctorProfile).toBeDefined();
      expect(doctorProfile?.specialization).toBe('Cardiology');
      expect(Number(doctorProfile?.consultationFee)).toBe(1500);
      expect(doctorProfile?.experienceYear).toBe(5);

      const otpRecord = await otpRepo.findOne({
        where: {
          email,
          purpose: OtpPurpose.EMAIL_VERIFICATION,
        },
        order: {
          created_at: 'DESC',
        },
      });

      expect(otpRecord).toBeDefined();

      const otp = capturedOtps.get(email);
      expect(otp).toBeDefined();

      expect(
        await bcrypt.compare(otp!, otpRecord!.otp_hash),
      ).toBe(true);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email,
          password: registrationData.password,
        })
        .expect(401);

      const verificationResponse = await request(app.getHttpServer())
        .post('/auth/verify-email')
        .send({
          email,
          otp,
        })
        .expect(201);

      expect(verificationResponse.body.isEmailVerified).toBe(true);

      const verifiedUser = await userRepo.findOneByOrFail({
        userid: userId,
      });

      expect(verifiedUser.isEmailVerified).toBe(true);

      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email,
          password: registrationData.password,
        })
        .expect(200);

      expect(loginResponse.body.accessToken).toBeDefined();
    });

    it('should reject creating another doctor with an already registered email', async () => {
      const admin = await createTestUser(UserRole.ADMIN);

      const email = `e2e-doctor-duplicate-${randomUUID()}@example.com`;
      createdEmails.push(email);

      const registrationData = createDoctorRegistrationData(email);

      await request(app.getHttpServer())
        .post('/doctors/create-doctor')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(registrationData)
        .expect(201);

      const savedUser = await userRepo.findOneByOrFail({
        email,
      });

      createdUserIds.push(savedUser.userid);

      await request(app.getHttpServer())
        .post('/doctors/create-doctor')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(registrationData)
        .expect(409);
    });
  });

  describe('AuthController - Password Reset Security', () => {
    it('should reject the old JWT after password reset', async () => {
      const patient = await createTestUser(UserRole.PATIENT);
      const email = patient.user.email;

      createdEmails.push(email);

      await emailService.generateAndSendOtp(
        email,
        OtpPurpose.PASSWORD_RESET,
      );

      const otp = capturedOtps.get(email);

      expect(otp).toBeDefined();

      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          email,
          otp,
          newPassword: 'NewPassword123!',
        })
        .expect(200);

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${patient.token}`)
        .expect(401);

      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email,
          password: 'NewPassword123!',
        })
        .expect(200);

      await request(app.getHttpServer())
        .get('/auth/me')
        .set(
          'Authorization',
          `Bearer ${loginResponse.body.accessToken}`,
        )
        .expect(200);
    });
  });

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await otpRepo.delete({
        email: In(createdEmails),
      });
    }

    if (createdUserIds.length > 0) {
      await patientRepo
        .createQueryBuilder()
        .delete()
        .where('"userid" IN (:...ids)', { ids: createdUserIds })
        .execute();

      await doctorRepo
        .createQueryBuilder()
        .delete()
        .where('"userid" IN (:...ids)', { ids: createdUserIds })
        .execute();

      await userRepo.delete(createdUserIds);
    }

    await app.close();
  });
});
