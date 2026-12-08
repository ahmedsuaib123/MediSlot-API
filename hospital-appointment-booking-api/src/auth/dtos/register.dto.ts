import { Transform, Type } from 'class-transformer';
import {IsEmail,IsEnum,IsInt,IsNotEmpty,IsString,Matches,Max,MaxLength,Min,MinLength} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BloodGroup, Gender } from '../../users/entities/users.entity.js';

export class RegisterDto {
  @ApiProperty({
    description: 'Patient full name',
    example: 'John Doe',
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
    description: 'Patient email address',
    example: 'patient@example.com',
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
    example: 'Patient@123',
    minLength: 8,
    maxLength: 20,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(20)
  password: string;

  @ApiProperty({
    description: 'Patient age',
    example: 24,
    minimum: 0,
    maximum: 120,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(120)
  age: number;

  @ApiProperty({
    description: 'Patient gender',
    enum: Gender,
    example: Gender.MALE,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({
    description: 'Patient blood group',
    enum: BloodGroup,
    example: BloodGroup.O_POSITIVE,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(BloodGroup)
  bloodGroup: BloodGroup;

  @ApiProperty({
    description: 'Patient residential address',
    example: 'Dhanmondi, Dhaka, Bangladesh',
    maxLength: 1000,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  address: string;

  @ApiProperty({
    description: 'Emergency contact mobile number',
    example: '01812345678',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @Matches(/^(?:\+8801|8801|01)[3-9]\d{8}$/, {
    message: 'Emergency contact must be a valid Bangladesh mobile number.',
  })
  emergencyContact: string;
}
