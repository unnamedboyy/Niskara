import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';
import { Role } from './entities/user.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const email = this.config.get<string>('SEED_HRD_EMAIL');
    const password = this.config.get<string>('SEED_HRD_PASSWORD');
    if (!email || !password) return;

    const exists = await this.usersService.findByEmail(email);
    if (exists) return;

    await this.usersService.create({ email, password, role: Role.HRD });
    this.logger.log(`Akun HRD awal dibuat: ${email}`);
  }
}