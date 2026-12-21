import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InternalKeyGuard } from '../common/internal-key.guard';
import { EmployeesService } from './employees.service';

@UseGuards(InternalKeyGuard)
@Controller('internal/employees')
export class InternalEmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get('lookup')
  lookup(@Query('ids') ids?: string) {
    const list = (ids ?? '')
      .split(',')
      .map((s) => parseInt(s, 10))
      .filter((n) => Number.isInteger(n));
    return this.employeesService.findByIds(list);
  }

  @Get(':id/exists')
  exists(@Param('id', ParseIntPipe) id: number) {
    return this.employeesService.exists(id);
  }
}