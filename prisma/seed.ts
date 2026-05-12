import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { DEFAULT_DEMO_PASSWORD, DEFAULT_DEMO_USERNAME } from '@ai-resume/shared';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash(DEFAULT_DEMO_PASSWORD, 12);

  await prisma.user.upsert({
    where: { username: DEFAULT_DEMO_USERNAME },
    update: { passwordHash },
    create: {
      username: DEFAULT_DEMO_USERNAME,
      passwordHash,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
