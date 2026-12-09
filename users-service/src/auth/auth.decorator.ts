import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

export const RequireAuth = () => {
  return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
    // This decorator can be used to mark methods that require authentication
    // The actual authentication is handled by the guard
    return descriptor;
  };
};
