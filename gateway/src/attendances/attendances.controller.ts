import { Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../auth/role';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ProxyService } from '../proxy/proxy.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendances')
export class AttendancesController {
  constructor(private readonly proxy: ProxyService) {}

  @Roles(Role.EMPLOYEE)
  @Post()
  checkIn(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('attendance', req, res);
  }

  @Roles(Role.EMPLOYEE)
  @Post('check-out')
  checkOut(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('attendance', req, res);
  }

  @Roles(Role.EMPLOYEE)
  @Get('today')
  today(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('attendance', req, res);
  }

  @Roles(Role.EMPLOYEE)
  @Get('me')
  mine(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('attendance', req, res);
  }

  @Roles(Role.HRD)
  @Get('export')
  export(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('attendance', req, res);
  }

  @Roles(Role.HRD)
  @Get('photo/:filename')
  photo(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('attendance', req, res);
  }

  @Roles(Role.HRD)
  @Get()
  findAll(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('attendance', req, res);
  }
}