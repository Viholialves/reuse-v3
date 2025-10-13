// prisma/seed.js
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed...");

  // === ADMIN ===
  const email = "admin@reuse.com";
  const password = "admin123";
  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.admins.upsert({
    where: { email },
    update: {},
    create: {
      email,
      password: hashedPassword,
    },
  });

  console.log("✅ Admin criado com sucesso!");

  // === SETTINGS ===
  const settings = [
    { setting: "pauseAll", value: "disable" },
    { setting: "cadProd", value: "enable" },
    { setting: "cadTrad", value: "enable" },
    { setting: "cadUser", value: "enable" },
  ];

  for (const s of settings) {
    await prisma.settings.upsert({
      where: { setting: s.setting },
      update: {},
      create: s,
    });
  }

  console.log("✅ Configurações padrão criadas com sucesso!");
}

main()
  .then(() => {
    console.log("🌱 Seed concluído!");
  })
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
