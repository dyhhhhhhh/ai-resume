import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    // Supabase transaction pooler can reject an eager `$connect()` while lazy query
    // connections succeed. Keep startup independent from the first database query.
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
