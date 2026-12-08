import { Type, Transform } from 'class-transformer';
import {IsEmail,IsEnum,IsInt,IsNotEmpty,IsNumber,IsString,MaxLength,Min,MinLength} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {Gender,BloodGroup} from '../../users/entities/users.entity.js';

export class CreateDoctorDto {
  @ApiProperty({ example: 'John Smith', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullname: string;

  @ApiProperty({ example: 'john@example.com', maxLength: 150 })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(150)
  email: string;

  @ApiProperty({ example: '01712345678', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  contact: string;

  @ApiProperty({ example: 35, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  age: number;

  @ApiProperty({ enum: Gender, example: Gender.MALE })
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({ enum: BloodGroup, example: BloodGroup.O_POSITIVE })
  @IsEnum(BloodGroup)
  bloodgroup: BloodGroup;

  @ApiProperty({ example: 'Doctor@123', minLength: 8, maxLength: 20, writeOnly: true })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(20)
  password: string;

  @ApiProperty({ example: 'Cardiology', minLength: 3, maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(50)
  specialization: string;

  @ApiProperty({ example: 800, minimum: 0, type: Number })
  @Type(() => Number)
  @IsNumber({
    maxDecimalPlaces: 2,
  })
  @Min(0)
  consultationFee: number;

  @ApiProperty({ example: 8, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  experienceYear: number;
}
