import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796777100917 implements MigrationInterface {
    name = 'InitialSchema1796777100917'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."users_gender_enum" AS ENUM('male', 'female', 'others')`);
        await queryRunner.query(`CREATE TYPE "public"."users_bloodgroup_enum" AS ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')`);
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('ADMIN', 'DOCTOR', 'PATIENT')`);
        await queryRunner.query(`CREATE TABLE "users" ("userid" SERIAL NOT NULL, "fullname" character varying(150) NOT NULL, "email" character varying(150) NOT NULL, "contact" character varying(20) NOT NULL, "age" integer, "gender" "public"."users_gender_enum", "bloodgroup" "public"."users_bloodgroup_enum", "role" "public"."users_role_enum" NOT NULL, "password_hash" character varying(255) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "is_email_verified" boolean NOT NULL DEFAULT true, "deactivated_at" TIMESTAMP, "token_version" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_37b098e31baedfa2b76e7876998" PRIMARY KEY ("userid"))`);
        await queryRunner.query(`CREATE TABLE "doctors" ("doctorid" SERIAL NOT NULL, "specialization" character varying(50) NOT NULL, "consultationFee" numeric(10,2) NOT NULL, "experienceYear" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "userid" integer NOT NULL, CONSTRAINT "REL_41c9d0a30f3d2ee2674541a3e9" UNIQUE ("userid"), CONSTRAINT "PK_20d64113263b1db80ccb2caba2d" PRIMARY KEY ("doctorid"))`);
        await queryRunner.query(`CREATE TYPE "public"."patients_bloodgroup_enum" AS ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')`);
        await queryRunner.query(`CREATE TABLE "patients" ("patientid" SERIAL NOT NULL, "bloodGroup" "public"."patients_bloodgroup_enum", "address" character varying(1000), "emergencyContact" character varying(20), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "userid" integer NOT NULL, CONSTRAINT "REL_f55c181619f1ceb1bfb9fd3cfa" UNIQUE ("userid"), CONSTRAINT "PK_a9db691bf6d22ef9dc650e8f792" PRIMARY KEY ("patientid"))`);
        await queryRunner.query(`CREATE TYPE "public"."slots_status_enum" AS ENUM('AVAILABLE', 'BOOKED')`);
        await queryRunner.query(`CREATE TABLE "slots" ("slotid" SERIAL NOT NULL, "slotDate" date NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "status" "public"."slots_status_enum" NOT NULL DEFAULT 'AVAILABLE', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "doctorid" integer, CONSTRAINT "PK_1a2152abd0f826eacdf3e325931" PRIMARY KEY ("slotid"))`);
        await queryRunner.query(`CREATE TYPE "public"."appointments_status_enum" AS ENUM('BOOKED', 'COMPLETED', 'CANCELLED', 'NO_SHOW')`);
        await queryRunner.query(`CREATE TABLE "appointments" ("appointment_id" SERIAL NOT NULL, "appointment_reason" character varying(500) NOT NULL, "consultation_fee" numeric(10,2) NOT NULL, "status" "public"."appointments_status_enum" NOT NULL DEFAULT 'BOOKED', "booked_at" TIMESTAMP NOT NULL DEFAULT now(), "cancelled_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "patient_id" integer NOT NULL, "slot_id" integer NOT NULL, CONSTRAINT "PK_dde485d1b7ca51845c075befb6b" PRIMARY KEY ("appointment_id"))`);
        await queryRunner.query(`CREATE INDEX "idx_appointments_patient_status" ON "appointments"  ("patient_id", "status") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_appointments_active_slot" ON "appointments"  ("slot_id") WHERE "status" = 'BOOKED'`);
        await queryRunner.query(`CREATE TYPE "public"."email_otps_purpose_enum" AS ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET')`);
        await queryRunner.query(`CREATE TABLE "email_otps" ("id" SERIAL NOT NULL, "email" character varying(150) NOT NULL, "otp_hash" character varying(255) NOT NULL, "purpose" "public"."email_otps_purpose_enum" NOT NULL, "expires_at" TIMESTAMP NOT NULL, "attempts" integer NOT NULL DEFAULT '0', "used_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_c66a6bae8086377ae2b0f5b177e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_email_otps_email_purpose_used_created" ON "email_otps"  ("email", "purpose", "used_at", "created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_email_otps_email_purpose_created" ON "email_otps"  ("email", "purpose", "created_at") `);
        await queryRunner.query(`ALTER TABLE "doctors" ADD CONSTRAINT "FK_41c9d0a30f3d2ee2674541a3e9b" FOREIGN KEY ("userid") REFERENCES "users"("userid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "patients" ADD CONSTRAINT "FK_f55c181619f1ceb1bfb9fd3cfab" FOREIGN KEY ("userid") REFERENCES "users"("userid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "slots" ADD CONSTRAINT "FK_ba98e09619b9ddc33adc3b44bd9" FOREIGN KEY ("doctorid") REFERENCES "doctors"("doctorid") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "FK_3330f054416745deaa2cc130700" FOREIGN KEY ("patient_id") REFERENCES "patients"("patientid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "FK_b1ccdd43ac8ccbb787c68a64a13" FOREIGN KEY ("slot_id") REFERENCES "slots"("slotid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_b1ccdd43ac8ccbb787c68a64a13"`);
        await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_3330f054416745deaa2cc130700"`);
        await queryRunner.query(`ALTER TABLE "slots" DROP CONSTRAINT "FK_ba98e09619b9ddc33adc3b44bd9"`);
        await queryRunner.query(`ALTER TABLE "patients" DROP CONSTRAINT "FK_f55c181619f1ceb1bfb9fd3cfab"`);
        await queryRunner.query(`ALTER TABLE "doctors" DROP CONSTRAINT "FK_41c9d0a30f3d2ee2674541a3e9b"`);
        await queryRunner.query(`DROP INDEX "public"."idx_email_otps_email_purpose_created"`);
        await queryRunner.query(`DROP INDEX "public"."idx_email_otps_email_purpose_used_created"`);
        await queryRunner.query(`DROP TABLE "email_otps"`);
        await queryRunner.query(`DROP TYPE "public"."email_otps_purpose_enum"`);
        await queryRunner.query(`DROP INDEX "public"."uq_appointments_active_slot"`);
        await queryRunner.query(`DROP INDEX "public"."idx_appointments_patient_status"`);
        await queryRunner.query(`DROP TABLE "appointments"`);
        await queryRunner.query(`DROP TYPE "public"."appointments_status_enum"`);
        await queryRunner.query(`DROP TABLE "slots"`);
        await queryRunner.query(`DROP TYPE "public"."slots_status_enum"`);
        await queryRunner.query(`DROP TABLE "patients"`);
        await queryRunner.query(`DROP TYPE "public"."patients_bloodgroup_enum"`);
        await queryRunner.query(`DROP TABLE "doctors"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
        await queryRunner.query(`DROP TYPE "public"."users_bloodgroup_enum"`);
        await queryRunner.query(`DROP TYPE "public"."users_gender_enum"`);
    }

}
