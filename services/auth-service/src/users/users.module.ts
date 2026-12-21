import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InternalKeyGuard } from '../common/internal-key.guard';
import { User } from './entities/user.entity';
import { SeedService } from './seed.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService, SeedService, InternalKeyGuard],
  exports: [UsersService],
})
export class UsersModule {}