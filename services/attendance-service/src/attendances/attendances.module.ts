import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InternalKeyGuard } from '../common/internal-key.guard';
import { AttendancesController } from './attendances.controller';
import { AttendancesService } from './attendances.service';
import { EmployeeClient } from './employee-client.service';
import { Attendance } from './entities/attendance.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Attendance])],
  controllers: [AttendancesController],
  providers: [AttendancesService, EmployeeClient, InternalKeyGuard],
})
export class AttendancesModule {}