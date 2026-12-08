import {IsString,IsNotEmpty,MaxLength,IsEmail,IsEnum,MinLength,IsInt,Min,ValidateIf,IsNumber} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {Gender,BloodGroup,UserRole} from '../entities/users.entity.js';

export class CreateUserDto {
  @ApiProperty({
    example: 'Kabir Rahman',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullname: string;

  @ApiProperty({
    example: 'john@example.com',
    maxLength: 150,
  })
  @IsEmail()
  @MaxLength(150)
  email: string;

  @ApiProperty({
    example: '01712345678',
    maxLength: 20,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  contact: string;

  @ApiProperty({
    example: 30,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  age: number;

  @ApiProperty({
    enum: Gender,
    example: Gender.MALE,
  })
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({
    enum: BloodGroup,
    example: BloodGroup.O_POSITIVE,
  })
  @IsEnum(BloodGroup)
  bloodgroup: BloodGroup;

  @ApiProperty({
    example: 'Password@123',
    minLength: 8,
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.PATIENT,
  })
  @IsNotEmpty()
  @IsEnum(UserRole)
  role: UserRole;

  @ApiProperty({
    example: 'Cardiology',
    description: 'Required when role is DOCTOR',
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.DOCTOR)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  specialization?: string;

  @ApiProperty({
    example: 800,
    description: 'Required when role is DOCTOR',
    minimum: 0,
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.DOCTOR)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  consultationFee?: number;

  @ApiProperty({
    example: 5,
    description: 'Required when role is DOCTOR',
    minimum: 0,
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.DOCTOR)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  experienceYear?: number;
}
