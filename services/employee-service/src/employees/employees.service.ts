import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AuthClient } from './auth-client.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { Employee } from './entities/employee.entity';

function csvCell(value: unknown): string {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    private readonly authClient: AuthClient,
  ) {}

  async create(dto: CreateEmployeeDto) {
    const { password, ...data } = dto;

    const exists = await this.employeeRepo.findOne({
      where: [{ nik: data.nik }, { email: data.email }],
    });
    if (exists) {
      throw new ConflictException('NIK atau email sudah terdaftar');
    }

    const employee = await this.employeeRepo.save(
      this.employeeRepo.create(data),
    );

    try {
      await this.authClient.createUser({
        email: employee.email,
        password,
        employeeId: employee.id,
      });
    } catch (err) {
      await this.employeeRepo.delete(employee.id);
      throw err;
    }

    return employee;
  }

  async findAll(search?: string, page = 1, limit = 10, status?: string) {
    const qb = this.employeeRepo.createQueryBuilder('e');

    if (search) {
      qb.andWhere('(e.fullName LIKE :s OR e.nik LIKE :s OR e.email LIKE :s)', {
        s: `%${search}%`,
      });
    }
    if (status === 'active') qb.andWhere('e.isActive = :a', { a: true });
    if (status === 'inactive') qb.andWhere('e.isActive = :a', { a: false });

    const [data, total] = await qb
      .orderBy('e.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit };
  }

  async exportCsv(search?: string, status?: string) {
    const qb = this.employeeRepo.createQueryBuilder('e');

    if (search) {
      qb.andWhere(
        '(e.fullName LIKE :s OR e.nik LIKE :s OR e.email LIKE :s)',
        { s: `%${search}%` },
      );
    }
    if (status === 'active') qb.andWhere('e.isActive = :a', { a: true });
    if (status === 'inactive') qb.andWhere('e.isActive = :a', { a: false });

    const rows = await qb.orderBy('e.fullName', 'ASC').take(50000).getMany();

    const header = [
      'NIK',
      'Nama',
      'Email',
      'Telepon',
      'Jabatan',
      'Departemen',
      'Tanggal Bergabung',
      'Status',
    ];
    const lines = [header.map(csvCell).join(',')];

    for (const e of rows) {
      lines.push(
        [
          e.nik,
          e.fullName,
          e.email,
          e.phone ?? '',
          e.position,
          e.department,
          e.joinDate,
          e.isActive ? 'Aktif' : 'Nonaktif',
        ]
          .map(csvCell)
          .join(','),
      );
    }
    return '\uFEFF' + lines.join('\r\n');
  }

  async findOne(id: number) {
    const employee = await this.employeeRepo.findOne({ where: { id } });
    if (!employee) {
      throw new NotFoundException(`Karyawan dengan id ${id} tidak ditemukan`);
    }
    return employee;
  }

  async update(id: number, dto: UpdateEmployeeDto) {
    const employee = await this.findOne(id);
    const oldEmail = employee.email;
    const emailChanged = dto.email !== undefined && dto.email !== oldEmail;

    if (emailChanged) {
      const dup = await this.employeeRepo.findOne({
        where: { email: dto.email },
      });
      if (dup && dup.id !== id) {
        throw new ConflictException('Email sudah terdaftar');
      }
      await this.authClient.updateEmail(id, dto.email!);
    }

    if (dto.isActive !== undefined && dto.isActive !== employee.isActive) {
      await this.authClient.setActive(id, dto.isActive);
    }

    Object.assign(employee, dto);
    try {
      return await this.employeeRepo.save(employee);
    } catch (err) {
      if (emailChanged) {
        await this.authClient.updateEmail(id, oldEmail).catch(() => {});
      }
      throw err;
    }
  }

  async remove(id: number) {
    const employee = await this.findOne(id);
    await this.authClient.setActive(id, false);
    employee.isActive = false;
    return this.employeeRepo.save(employee);
  }

  async findByIds(ids: number[]) {
    if (ids.length === 0) return [];
    const rows = await this.employeeRepo.find({ where: { id: In(ids) } });
    return rows.map((e) => ({ id: e.id, nik: e.nik, fullName: e.fullName }));
  }

  async exists(id: number) {
    const e = await this.employeeRepo.findOne({ where: { id } });
    return { exists: !!e, isActive: !!e?.isActive };
  }
}