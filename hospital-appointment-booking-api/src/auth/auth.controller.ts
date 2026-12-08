<<<<<<< HEAD
import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
=======
import {Body,Controller,Get,HttpCode,Post,Req} from '@nestjs/common';
import {ApiTags,ApiOperation,ApiResponse,ApiBearerAuth,ApiBody,ApiUnauthorizedResponse} from '@nestjs/swagger';
>>>>>>> d974462 (Updated)
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dtos/register.dto.js';
import { RegisterDoctorDto } from './dtos/register-doctor.dto.js';
import { LoginDto } from './dtos/login.dto.js';
<<<<<<< HEAD
=======
import { VerifyEmailDto } from './dtos/verify-email.dto.js';
import { ResendOtpDto } from './dtos/resend-otp.dto.js';
import { ForgotPasswordDto } from './dtos/forgot-password.dto.js';
import { ResetPasswordDto } from './dtos/reset-password.dto.js';
>>>>>>> d974462 (Updated)
import { Public } from './public.decorator.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
<<<<<<< HEAD
=======
  @ApiOperation({ summary: 'Register a new patient' })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({ status: 201, description: 'Patient registered successfully. Verification OTP sent.' })
  @ApiResponse({ status: 400, description: 'Invalid registration data.' })
  @ApiResponse({ status: 409, description: 'Email already exists.' })
>>>>>>> d974462 (Updated)
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

<<<<<<< HEAD
  @Public()
  @Post('login')
  @HttpCode(200)
=======
  @Public()
  @Post('register/doctor')
  @ApiOperation({ summary: 'Register a new doctor' })
  @ApiBody({ type: RegisterDoctorDto })
  @ApiResponse({ status: 201, description: 'Doctor registered successfully. Verification OTP sent.' })
  @ApiResponse({ status: 400, description: 'Invalid registration data.' })
  @ApiResponse({ status: 409, description: 'Email already exists.' })
  registerDoctor(@Body() dto: RegisterDoctorDto) {
    return this.authService.registerDoctor(dto);
  }

  @Public()
  @Post('verify-email')
  @ApiOperation({ summary: 'Verify email using OTP' })
  @ApiBody({ type: VerifyEmailDto })
  @ApiResponse({ status: 201, description: 'Email verified successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid or expired OTP.' })
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.email, dto.otp);
  }

  @Public()
  @Post('resend-otp')
  @ApiOperation({ summary: 'Resend email verification OTP' })
  @ApiBody({ type: ResendOtpDto })
  @ApiResponse({ status: 201, description: 'Verification OTP resent successfully.' })
  @ApiResponse({ status: 400, description: 'OTP resend limit or cooldown reached.' })
  resendOtp(@Body() dto: ResendOtpDto) {
    return this.authService.resendVerificationOtp(dto.email);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Request a password reset OTP' })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({ status: 200, description: 'Password reset instructions processed.' })
  @ApiResponse({ status: 400, description: 'Invalid request.' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reset password using OTP' })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({ status: 200, description: 'Password reset successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid or expired OTP.' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login and receive JWT access token' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: 'Login successful. JWT access token returned.' })
  @ApiResponse({ status: 401, description: 'Invalid credentials or account not verified.' })
>>>>>>> d974462 (Updated)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  
  @Get('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get the currently authenticated user profile' })
  @ApiResponse({ status: 200, description: 'Authenticated user profile returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT token.' })
  me(@Req() req: Request) {
<<<<<<< HEAD
    const user = req.user as { id: number; email: string; role: string };
=======
    const user = req.user as { id: number };
>>>>>>> d974462 (Updated)
    return this.authService.me(user.id);
  }
}