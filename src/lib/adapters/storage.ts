import { mkdir } from "node:fs/promises";
import path from "node:path";
import { slugify } from "@/lib/utils";

const driveFolders = ["01_Registrations", "02_Attendance", "03_Assessments", "04_Vouchers", "99_Audit"];

export async function provisionDriveRepository(driveName: string) {
  const basePath = path.join(process.cwd(), "storage", "drives", slugify(driveName));

  await mkdir(basePath, { recursive: true });

  await Promise.all(
    driveFolders.map(async (folder) => {
      await mkdir(path.join(basePath, folder), { recursive: true });
    }),
  );

  return {
    basePath,
    folders: driveFolders.map((folder) => path.join(basePath, folder)),
  };
}
