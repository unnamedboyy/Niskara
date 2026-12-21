import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InternalKeyGuard } from '../common/internal-key.guard';
import { AuthClient } from './auth-client.service';
import { Employee } from './entities/employee.entity';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { InternalEmployeesController } from './internal-employees.controller';
import { EmployeeSeedService as SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Employee])],
  controllers: [EmployeesController, InternalEmployeesController],
  providers: [EmployeesService, AuthClient, InternalKeyGuard, SeedService],
  exports: [EmployeesService],
})
export class EmployeesModule {}