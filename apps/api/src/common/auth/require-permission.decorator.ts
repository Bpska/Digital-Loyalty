import { SetMetadata } from '@nestjs/common';
import type { Permission } from './permissions';
export const REQUIRED_PERMISSIONS = 'required_permissions';
export const RequirePermission = (...permissions: Permission[]): MethodDecorator & ClassDecorator => SetMetadata(REQUIRED_PERMISSIONS, permissions);
