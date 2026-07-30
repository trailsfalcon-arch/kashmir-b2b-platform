import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../enums';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Read handler metadata first, then fall back to the controller class.
    // Using getAllAndOverride (not get) is what makes class-level @Roles work —
    // several controllers declare @Roles once on the class and nothing per-method.
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true; // No roles specified = accessible to all authenticated users
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    return !!user && requiredRoles.includes(user.role);
  }
}
