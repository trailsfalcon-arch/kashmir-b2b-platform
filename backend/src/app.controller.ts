import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'Kashmir B2B Platform API',
      timestamp: new Date().toISOString(),
    };
  }
}
