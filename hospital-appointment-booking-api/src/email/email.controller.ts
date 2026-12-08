import { Controller, Get } from '@nestjs/common';
import {ApiTags,ApiOperation,ApiResponse,ApiBearerAuth,ApiUnauthorizedResponse,ApiForbiddenResponse} from '@nestjs/swagger';

import { EmailService } from './email.service.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';

@ApiTags('Email')
@ApiBearerAuth('JWT-auth')
@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Get('verify-connection')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Verify Gmail SMTP connection' })
  @ApiResponse({
    status: 200,
    description: 'Gmail SMTP connection verified successfully.',
    schema: {
      example: {
        status: 'success',
        message: 'Gmail SMTP connection verified successfully.',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description: 'Only administrators can access this endpoint.',
  })
  async verifyConnection() {
    await this.emailService.verifyConnection();

    return {
      status: 'success',
      message: 'Gmail SMTP connection verified successfully.',
    };
  }
}
