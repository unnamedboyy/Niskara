import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { existsSync } from 'fs';
import { basename, join } from 'path';
import { InternalKeyGuard } from '../common/internal-key.guard';
import { AttendancesService } from './attendances.service';
import { photoUploadOptions, UPLOAD_DIR } from './photo-upload.config';

function requireEmployeeId(raw?: string): number {
  const id = parseInt(raw ?? '', 10);
  if (!Number.isInteger(id)) {
    throw new BadRequestException('Akun ini tidak terhubung ke data karyawan');
  }
  return id;
}

@UseGuards(InternalKeyGuard)
@Controller('attendances')
export class AttendancesController {
  constructor(private readonly attendancesService: AttendancesService) {}

  // untuk Clock in (form-data: photo wajib, note opsional)
  @Post()
  @UseInterceptors(FileInterceptor('photo', photoUploadOptions))
  checkIn(
    @Headers('x-user-employee-id') employeeIdHeader: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('note') note?: string,
  ) {
    const employeeId = requireEmployeeId(employeeIdHeader);
    if (!file) throw new BadRequestException('Foto wajib diupload');
    return this.attendancesService.checkIn(
      employeeId,
      `attendance/${file.filename}`,
      note,
    );
  }

  // untuk Clock out (form-data: photo wajib)
  @Post('check-out')
  @UseInterceptors(FileInterceptor('photo', photoUploadOptions))
  checkOut(
    @Headers('x-user-employee-id') employeeIdHeader: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const employeeId = requireEmployeeId(employeeIdHeader);
    if (!file) throw new BadRequestException('Foto wajib diupload');
    return this.attendancesService.checkOut(
      employeeId,
      `attendance/${file.filename}`,
    );
  }

  @Get('today')
  today(@Headers('x-user-employee-id') employeeIdHeader: string) {
    return this.attendancesService.today(requireEmployeeId(employeeIdHeader));
  }

  @Get('me')
  findMine(
    @Headers('x-user-employee-id') employeeIdHeader: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.attendancesService.findMine(
      requireEmployeeId(employeeIdHeader),
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

    @Get('export')
  async export(
    @Res() res: Response,
    @Query('date') date?: string,
    @Query('employeeId') employeeId?: string,
  ) {
    const csv = await this.attendancesService.exportCsv({
      date,
      employeeId: employeeId ? parseInt(employeeId, 10) : undefined,
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="rekap-absensi-${Date.now()}.csv"`,
    );
    res.send(csv);
  }

  // Foto masuk dan pulang disimpan di folder yang sama
  @Get('photo/:filename')
  photo(@Param('filename') filename: string, @Res() res: Response) {
    const full = join(UPLOAD_DIR, basename(filename));
    if (!existsSync(full)) throw new NotFoundException('Foto tidak ditemukan');
    return res.sendFile(full);
  }

  @Get()
  findAll(
    @Query('date') date?: string,
    @Query('employeeId') employeeId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.attendancesService.findAll(
      { date, employeeId: employeeId ? parseInt(employeeId, 10) : undefined },
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }
}