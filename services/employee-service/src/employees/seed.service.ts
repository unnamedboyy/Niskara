import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from './entities/employee.entity';

interface EmployeeSeedItem {
  nik: string;
  fullName: string;
  email: string;
  phone?: string;
  position: string;
  department: string;
  joinDate: string;
  isActive: boolean;
}

const DUMMY_EMPLOYEES: EmployeeSeedItem[] = [
  {
    nik: 'EMP001',
    fullName: 'Budi Santoso',
    email: 'budi.dummy@niskara.local',
    phone: '081234567801',
    position: 'Backend Engineer',
    department: 'Engineering',
    joinDate: '2025-01-10',
    isActive: true,
  },
  {
    nik: 'EMP002',
    fullName: 'Sari Wulandari',
    email: 'sari.dummy@niskara.local',
    phone: '081234567802',
    position: 'Frontend Engineer',
    department: 'Engineering',
    joinDate: '2025-01-15',
    isActive: true,
  },
  {
    nik: 'EMP003',
    fullName: 'Rizky Pratama',
    email: 'rizky.dummy@niskara.local',
    phone: '081234567803',
    position: 'QA Engineer',
    department: 'Quality Assurance',
    joinDate: '2025-02-01',
    isActive: true,
  },
  {
    nik: 'EMP004',
    fullName: 'Nadia Kusuma',
    email: 'nadia.dummy@niskara.local',
    phone: '081234567804',
    position: 'System Analyst',
    department: 'Product & Tech',
    joinDate: '2025-02-10',
    isActive: true,
  },
  {
    nik: 'EMP005',
    fullName: 'Dimas Wijaya',
    email: 'dimas.dummy@niskara.local',
    phone: '081234567805',
    position: 'Data Analyst',
    department: 'Business Intelligence',
    joinDate: '2025-03-01',
    isActive: true,
  },
  {
    nik: 'EMP006',
    fullName: 'Ayu Lestari',
    email: 'ayu.dummy@niskara.local',
    phone: '081234567806',
    position: 'HR Specialist',
    department: 'Human Resources',
    joinDate: '2025-03-12',
    isActive: true,
  },
];

@Injectable()
export class EmployeeSeedService implements OnModuleInit {
  private readonly logger = new Logger(EmployeeSeedService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  async onModuleInit(): Promise<void> {
    const seedDummy = this.config.get<string>('SEED_DUMMY') === 'true';
    const nodeEnv = this.config.get<string>('NODE_ENV');
    const allowProdSeed = this.config.get<string>('ALLOW_PROD_SEED') === 'true';

    if (!seedDummy) return;
    if (nodeEnv === 'production' && !allowProdSeed) {
      this.logger.warn(
        'Lewati seed employee dummy karena NODE_ENV=production (set ALLOW_PROD_SEED=true jika ingin memaksa).',
      );
      return;
    }

    let inserted = 0;
    for (const item of DUMMY_EMPLOYEES) {
      const exists = await this.employeeRepo.findOne({
        where: [{ nik: item.nik }, { email: item.email }],
      });
      if (exists) continue;

      const entity = this.employeeRepo.create(item);
      await this.employeeRepo.save(entity);
      inserted++;
    }

    if (inserted > 0) {
      this.logger.log(`Seed employee dummy selesai: ${inserted} data baru.`);
    }
  }
}