import {Column,CreateDateColumn,Entity,Index,PrimaryGeneratedColumn} from 'typeorm';

export enum OtpPurpose {
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PASSWORD_RESET = 'PASSWORD_RESET',
}

@Entity('email_otps')
@Index('idx_email_otps_email_purpose_created', [
  'email',
  'purpose',
  'created_at',
])
@Index('idx_email_otps_email_purpose_used_created', [
  'email',
  'purpose',
  'used_at',
  'created_at',
])
export class EmailOtp {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'varchar',
    length: 150,
  })
  email: string;

  @Column({
    type: 'varchar',
    length: 255,
  })
  otp_hash: string;

  @Column({
    type: 'enum',
    enum: OtpPurpose,
  })
  purpose: OtpPurpose;

  @Column({
    type: 'timestamp',
  })
  expires_at: Date;

  @Column({
    type: 'int',
    default: 0,
  })
  attempts: number;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  used_at: Date | null;

  @CreateDateColumn({
    type: 'timestamp',
  })
  created_at: Date;
}