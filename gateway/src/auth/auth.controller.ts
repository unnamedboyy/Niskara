import { Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { ProxyService } from '../proxy/proxy.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly proxy: ProxyService) {}

  // ini pengaturan 5 percobaan login per menit (60 detik)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  login(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('auth', req, res);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: Request) {
    return (req as any).user;
  }
}