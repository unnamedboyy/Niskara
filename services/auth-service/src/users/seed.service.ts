import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';
import { Role } from './entities/user.entity';

const DUMMY_USERS = [
  { email: 'budi.dummy@niskara.local', nik: 'EMP001' },
  { email: 'sari.dummy@niskara.local', nik: 'EMP002' },
  { email: 'rizky.dummy@niskara.local', nik: 'EMP003' },
  { email: 'nadia.dummy@niskara.local', nik: 'EMP004' },
  { email: 'dimas.dummy@niskara.local', nik: 'EMP005' },
  { email: 'ayu.dummy@niskara.local', nik: 'EMP006' },
];

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedInitialHrd();

    if (!this.canSeedDummy()) return;
    await this.seedDummyEmployeesAuth();
  }

  private canSeedDummy(): boolean {
    const enabled = this.config.get<string>('SEED_DUMMY') === 'true';
    const nodeEnv = this.config.get<string>('NODE_ENV');
    return enabled && nodeEnv !== 'production';
  }

  private async seedInitialHrd(): Promise<void> {
    const email = this.config.get<string>('SEED_HRD_EMAIL');
    const password = this.config.get<string>('SEED_HRD_PASSWORD');
    if (!email || !password) return;

    const exists = await this.usersService.findByEmail(email);
    if (exists) return;

    await this.usersService.create({ email, password, role: Role.HRD });
    this.logger.log(`Akun HRD awal dibuat: ${email}`);
  }

  private async seedDummyEmployeesAuth(): Promise<void> {
    const password = this.config.get<string>('SEED_DUMMY_PASSWORD') ?? 'NiskaraDummy123!';
    let created = 0;

    for (const item of DUMMY_USERS) {
      const exists = await this.usersService.findByEmail(item.email);
      if (exists) continue;

      await this.usersService.create({
        email: item.email,
        password,
        role: Role.EMPLOYEE,
      });
      created++;
    }

    if (created > 0) {
      this.logger.log(`Seed auth dummy selesai: ${created} akun EMPLOYEE dibuat.`);
    }
  }
}