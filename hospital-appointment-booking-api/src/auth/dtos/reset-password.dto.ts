import { Transform } from 'class-transformer';
import {IsEmail,IsNotEmpty,IsString,Matches,MaxLength,MinLength} from 'class-validator';

export class ResetPasswordDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(150)
  email: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{6}$/, {
    message: 'OTP must be exactly 6 digits.',
  })
  otp: string;

  @IsString()
  @MinLength(8)
  @MaxLength(20)
  newPassword: string;
}