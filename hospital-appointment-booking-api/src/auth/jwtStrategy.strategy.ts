import {Injectable,UnauthorizedException} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';

import { Users } from '../users/entities/users.entity.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(Users)
    private readonly userRepo: Repository<Users>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      ignoreExpiration: false,
    });
  }

  async validate(payload: any) {
    if (
      !payload?.id ||
      !Number.isInteger(payload.id) ||
      !Number.isInteger(payload.tokenVersion)
    ) {
      throw new UnauthorizedException(
        'Invalid authentication token',
      );
    }

    const user = await this.userRepo.findOne({
      where: {
        userid: payload.id,
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'User account not found',
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Your account is inactive',
      );
    }

    if (!user.isEmailVerified) {
      throw new UnauthorizedException(
        'Your email is not verified',
      );
    }

    if (payload.tokenVersion !== user.tokenVersion) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

<<<<<<< HEAD
async validate(payload: any) {
  console.log('JWT PAYLOAD:', payload);

  return {
    id: payload.id,
    email: payload.email,
    role: payload.role,
  };
=======
    return {
      id: user.userid,
      email: user.email,
      role: user.role,
    };
  }
>>>>>>> d974462 (Updated)
}
