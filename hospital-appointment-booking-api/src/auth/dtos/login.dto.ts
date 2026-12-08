import { Transform } from 'class-transformer';
import {IsEmail,IsNotEmpty,IsString,MaxLength} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'Registered user email address',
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
    description: 'Account password',
    example: 'Patient@123',
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}
