import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/jwt-auth.guard';

@ApiTags('Health')
@Controller('api')
export class HealthController {
  @Get('health')
  @Public()
  health() {
    return { status: 'ok', app: 'SteamTest', time: new Date().toISOString() };
  }
}
