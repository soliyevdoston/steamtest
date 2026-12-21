import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Public } from '../common/jwt-auth.guard';

@ApiTags('Auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('admin-login')
  @Public()
  @ApiOperation({ summary: 'Admin login' })
  adminLogin(@Body() body: { username: string; password: string }) {
    return this.authService.adminLogin(body.username, body.password);
  }

  @Post('student-login')
  @Public()
  @ApiOperation({ summary: 'O\'quvchi login (guruh)' })
  studentLogin(@Body() body: { username: string; password: string }) {
    return this.authService.studentLogin(body.username, body.password);
  }
}
