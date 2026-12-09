
import 'dotenv/config';
import { DataSource } from 'typeorm';

import { Users } from '../users/entities/users.entity.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';
import { Patients } from '../patients/entities/patients.entity.js';
import { Slots } from '../slots/entities/slots.entity.js';
import { Appointments } from '../appointments/entities/appointments.entity.js';
import { EmailOtp } from '../email/entities/email-otp.entity.js';

const migrationDatabase = process.env.MIGRATION_DB_DATABASE;

if (!migrationDatabase) {
  throw new Error(
    'MIGRATION_DB_DATABASE is required. Refusing to connect.',
  );
}

if (migrationDatabase !== 'medislot_migration_dev') {
  throw new Error(
    'Migration DataSource can only connect to medislot_migration_dev.',
  );
}

export default new DataSource({
  type: 'postgres',

  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),

  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,

  database: migrationDatabase,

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
  logging: true,
});
