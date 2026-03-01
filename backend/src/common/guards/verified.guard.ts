import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class VerifiedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user.is_verified) {
      throw new ForbiddenException(
        'Your account must be verified before you can perform this action. Please upload required documents and wait for admin approval.',
      );
    }

    return true;
  }
}
