import type { Permission } from './permissions';
export declare const REQUIRED_PERMISSIONS = "required_permissions";
export declare const RequirePermission: (...permissions: Permission[]) => MethodDecorator & ClassDecorator;
