import { All, Controller, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../auth/role';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ProxyService } from '../proxy/proxy.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.HRD)
@Controller()
export class EmployeesController {
  constructor(private readonly proxy: ProxyService) {}

  @All(['employees', 'employees/*path'])
  forward(@Req() req: Request, @Res() res: Response) {
    this.proxy.forward('employee', req, res);
  }
}