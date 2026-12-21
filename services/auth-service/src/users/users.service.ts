import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Role, User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  findByEmail(email: string) {
    return this.userRepo.findOne({ where: { email } });
  }

  findById(id: number) {
    return this.userRepo.findOne({ where: { id } });
  }

  async create(data: {
    email: string;
    password: string;
    role: Role;
    employeeId?: number;
  }) {
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = this.userRepo.create({
      email: data.email,
      passwordHash,
      role: data.role,
      employeeId: data.employeeId ?? null,
    });
    return this.userRepo.save(user);
  }

  async setActiveByEmployeeId(employeeId: number, isActive: boolean) {
    await this.userRepo.update({ employeeId }, { isActive });
  }

  async deleteByEmployeeId(employeeId: number) {
    await this.userRepo.delete({ employeeId });
  }

  findByEmployeeId(employeeId: number) {
    return this.userRepo.findOne({ where: { employeeId } });
  }

  async updateEmailByEmployeeId(employeeId: number, email: string) {
    await this.userRepo.update({ employeeId }, { email });
  }
}