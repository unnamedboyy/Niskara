import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InternalKeyGuard } from '../common/internal-key.guard';
import { Role } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { SetActiveDto } from './dto/set-active.dto';
import { UsersService } from './users.service';
import { NotFoundException } from '@nestjs/common';
import { UpdateEmailDto } from './dto/update-email.dto';

@UseGuards(InternalKeyGuard)
@Controller('internal/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  async create(@Body() dto: CreateUserDto) {
    const exists = await this.usersService.findByEmail(dto.email);
    if (exists) throw new ConflictException('Email sudah terdaftar');
    const user = await this.usersService.create({
      email: dto.email,
      password: dto.password,
      role: Role.EMPLOYEE,
      employeeId: dto.employeeId,
    });
    return { id: user.id, email: user.email, employeeId: user.employeeId };
  }

  @Patch('employee/:employeeId/active')
  async setActive(
    @Param('employeeId', ParseIntPipe) employeeId: number,
    @Body() dto: SetActiveDto,
  ) {
    await this.usersService.setActiveByEmployeeId(employeeId, dto.isActive);
    return { employeeId, isActive: dto.isActive };
  }

  @Patch('employee/:employeeId/email')
  async updateEmail(
    @Param('employeeId', ParseIntPipe) employeeId: number,
    @Body() dto: UpdateEmailDto,
  ) {
    const user = await this.usersService.findByEmployeeId(employeeId);
    if (!user) throw new NotFoundException('Akun tidak ditemukan');

    const taken = await this.usersService.findByEmail(dto.email);
    if (taken && taken.id !== user.id) {
      throw new ConflictException('Email sudah terdaftar');
    }

    await this.usersService.updateEmailByEmployeeId(employeeId, dto.email);
    return { employeeId, email: dto.email };
  }

  @Delete('employee/:employeeId')
  async removeByEmployee(@Param('employeeId', ParseIntPipe) employeeId: number) {
    await this.usersService.deleteByEmployeeId(employeeId);
    return { deleted: true };
  }
}