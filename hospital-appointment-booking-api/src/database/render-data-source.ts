import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Users } from '../users/entities/users.entity.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';
import { Patients } from '../patients/entities/patients.entity.js';
import { Slots } from '../slots/entities/slots.entity.js';
import { Appointments } from '../appointments/entities/appointments.entity.js';
import { EmailOtp } from '../email/entities/email-otp.entity.js';


const requiredVariables = [
  'DB_HOST',
  'DB_USERNAME',
  'DB_PASSWORD',
  'DB_DATABASE',
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing production variable: ${variable}`);
  }
}

// Never allow this DataSource to connect to a local database.
if (process.env.DB_DATABASE !== 'medislot_u932') {
  throw new Error(
    'Production DataSource can only connect to the Render MediSlot database.',
  );
}

export default new DataSource({
  type: 'postgres',

  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),

  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,

  database: process.env.DB_DATABASE,

  entities: [
    Users,
    Doctors,
    Patients,
    Slots,
    Appointments,
    EmailOtp,
  ],

  migrations: ['src/database/migrations/*.ts'],

  synchronize: false,
  migrationsRun: false,
  logging: true,

  ssl:
    process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: false }
      : false,
});
