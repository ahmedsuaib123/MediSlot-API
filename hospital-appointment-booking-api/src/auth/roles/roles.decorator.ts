import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../users/entities/users.entity.js';

 export const Roles =(...roles: UserRole[]) => SetMetadata('roles',roles);


 