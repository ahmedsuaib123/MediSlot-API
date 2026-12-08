import { Transform, Type } from 'class-transformer';
import {IsEmail,IsEnum,IsInt,IsNotEmpty,IsNumber,IsString,Matches,Max,MaxLength,Min,MinLength} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BloodGroup, Gender } from '../../users/entities/users.entity.js';

export class RegisterDoctorDto {
  @ApiProperty({
    description: 'Doctor full name',
    example: 'Dr. Kabir Rahman',
    minLength: 3,
    maxLength: 100,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  fullName: string;

  @ApiProperty({
    description: 'Doctor email address',
    example: 'doctor@example.com',
    maxLength: 150,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(150)
  email: string;

  @ApiProperty({
    description: 'Bangladesh mobile number',
    example: '01712345678',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @Matches(/^(?:\+8801|8801|01)[3-9]\d{8}$/, {
    message: 'Contact must be a valid Bangladesh mobile number.',
  })
  contact: string;

  @ApiProperty({
    description: 'Account password (8–20 characters)',
    example: 'Doctor@123',
    minLength: 8,
    maxLength: 20,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(20)
  password: string;

  @ApiProperty({
    description: 'Doctor age (18–120 years)',
    example: 30,
    minimum: 18,
    maximum: 120,
  })
  @Type(() => Number)
  @IsInt()
  @Min(18)
  @Max(120)
  age: number;

  @ApiProperty({
    description: 'Doctor gender',
    enum: Gender,
    example: Gender.MALE,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({
    description: 'Doctor blood group',
    enum: BloodGroup,
    example: BloodGroup.O_POSITIVE,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(BloodGroup)
  bloodGroup: BloodGroup;

  @ApiProperty({
    description: 'Medical specialization',
    example: 'Cardiology',
    maxLength: 50,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  specialization: string;

  @ApiProperty({
    description: 'Consultation fee (up to 2 decimal places)',
    example: 800.00,
    minimum: 0,
    type: Number,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  consultationFee: number;

  @ApiProperty({
    description: 'Years of professional experience',
    example: 5,
    minimum: 0,
    maximum: 60,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60)
  experienceYear: number;
}
