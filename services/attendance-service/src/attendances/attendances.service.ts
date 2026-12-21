import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { EmployeeClient } from './employee-client.service';
import { Attendance } from './entities/attendance.entity';

function todayString(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function workMinutesOf(a: Attendance): number | null {
  if (!a.checkOutAt) return null;
  const diff =
    new Date(a.checkOutAt).getTime() - new Date(a.checkInAt).getTime();
  return Math.max(0, Math.floor(diff / 60000));
}

function withWorkMinutes(a: Attendance) {
  return { ...a, workMinutes: workMinutesOf(a) };
}

function csvCell(value: unknown): string {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function timeOf(d: Date | null): string {
  if (!d) return '';
  const x = new Date(d);
  return `${pad2(x.getHours())}:${pad2(x.getMinutes())}:${pad2(x.getSeconds())}`;
}

function hm(minutes: number | null): string {
  if (minutes == null) return 'Belum clock out';
  return `${Math.floor(minutes / 60)} j ${minutes % 60} m`;
}

@Injectable()
export class AttendancesService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepo: Repository<Attendance>,
    private readonly employeeClient: EmployeeClient,
  ) {}

  private async assertActive(employeeId: number) {
    const info = await this.employeeClient.exists(employeeId);
    if (!info.exists || !info.isActive) {
      throw new ForbiddenException('Karyawan tidak aktif');
    }
  }

  async checkIn(employeeId: number, photoPath: string, note?: string) {
    await this.assertActive(employeeId);

    const attendanceDate = todayString();

    const exists = await this.attendanceRepo.findOne({
      where: { employeeId, attendanceDate },
    });
    if (exists) {
      throw new ConflictException('Kamu sudah absen hari ini');
    }

    const attendance = this.attendanceRepo.create({
      employeeId,
      attendanceDate,
      checkInAt: new Date(),
      photoPath,
      checkOutAt: null,
      checkOutPhotoPath: null,
      note: note ?? null,
    });

    try {
      return withWorkMinutes(await this.attendanceRepo.save(attendance));
    } catch (e: any) {
      if (e?.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Kamu sudah absen hari ini');
      }
      throw e;
    }
  }

  async checkOut(employeeId: number, photoPath: string) {
    await this.assertActive(employeeId);

    const record = await this.attendanceRepo.findOne({
      where: { employeeId, attendanceDate: todayString() },
    });
    if (!record) {
      throw new BadRequestException('Kamu belum clock in hari ini');
    }
    if (record.checkOutAt) {
      throw new ConflictException('Kamu sudah clock out hari ini');
    }

    const result = await this.attendanceRepo.update(
      { id: record.id, checkOutAt: IsNull() },
      { checkOutAt: new Date(), checkOutPhotoPath: photoPath },
    );
    if (!result.affected) {
      throw new ConflictException('Kamu sudah clock out hari ini');
    }

    const updated = await this.attendanceRepo.findOneByOrFail({ id: record.id });
    return withWorkMinutes(updated);
  }

  async exportCsv(filter: { date?: string; employeeId?: number }) {
    const qb = this.attendanceRepo.createQueryBuilder('a');
    if (filter.date) {
      qb.andWhere('a.attendanceDate = :date', { date: filter.date });
    }
    if (filter.employeeId) {
      qb.andWhere('a.employeeId = :eid', { eid: filter.employeeId });
    }
    const rows = await qb
      .orderBy('a.attendanceDate', 'DESC')
      .addOrderBy('a.checkInAt', 'DESC')
      .take(50000)
      .getMany();

    const ids = [...new Set(rows.map((r) => r.employeeId))];
    const employees = await this.employeeClient.lookup(ids);
    const byId = new Map(employees.map((e) => [e.id, e]));

    const header = [
      'Tanggal',
      'NIK',
      'Nama',
      'Masuk',
      'Pulang',
      'Total Menit',
      'Total Jam',
      'Catatan',
    ];
    const lines = [header.map(csvCell).join(',')];

    let sum = 0;
    for (const a of rows) {
      const wm = workMinutesOf(a);
      if (wm != null) sum += wm;
      const emp = byId.get(a.employeeId);
      lines.push(
        [
          a.attendanceDate,
          emp?.nik ?? '',
          emp?.fullName ?? '',
          timeOf(a.checkInAt),
          timeOf(a.checkOutAt),
          wm ?? '',
          hm(wm),
          a.note ?? '',
        ]
          .map(csvCell)
          .join(','),
      );
    }

    lines.push('');
    lines.push(
      ['', '', 'TOTAL JAM KERJA', '', '', sum, hm(sum), ''].map(csvCell).join(','),
    );

    return '\uFEFF' + lines.join('\r\n');
  }

  async today(employeeId: number) {
    const record = await this.attendanceRepo.findOne({
      where: { employeeId, attendanceDate: todayString() },
    });
    return {
      hasCheckedIn: !!record,
      hasCheckedOut: !!record?.checkOutAt,
      attendance: record ? withWorkMinutes(record) : null,
    };
  }

  async findMine(employeeId: number, page = 1, limit = 10) {
    const [rows, total] = await this.attendanceRepo.findAndCount({
      where: { employeeId },
      order: { attendanceDate: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data: rows.map(withWorkMinutes), total, page, limit };
  }

  async findAll(
    filter: { date?: string; employeeId?: number },
    page = 1,
    limit = 10,
  ) {
    const qb = this.attendanceRepo.createQueryBuilder('a');

    if (filter.date) {
      qb.andWhere('a.attendanceDate = :date', { date: filter.date });
    }
    if (filter.employeeId) {
      qb.andWhere('a.employeeId = :eid', { eid: filter.employeeId });
    }

    const [rows, total] = await qb
      .orderBy('a.checkInAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const ids = [...new Set(rows.map((r) => r.employeeId))];
    const employees = await this.employeeClient.lookup(ids);
    const byId = new Map(employees.map((e) => [e.id, e]));

    const data = rows.map((a) => ({
      id: a.id,
      employeeId: a.employeeId,
      nik: byId.get(a.employeeId)?.nik ?? null,
      fullName: byId.get(a.employeeId)?.fullName ?? null,
      attendanceDate: a.attendanceDate,
      checkInAt: a.checkInAt,
      checkOutAt: a.checkOutAt,
      workMinutes: workMinutesOf(a),
      photoPath: a.photoPath,
      checkOutPhotoPath: a.checkOutPhotoPath,
      note: a.note,
    }));

    return { data, total, page, limit };
  }
}