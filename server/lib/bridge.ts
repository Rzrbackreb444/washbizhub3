import { writeFile, copyFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { dirname } from 'path';

export async function applyPatch(filePath: string, content: string) {
  // Ensure parent directory exists
  const dir = dirname(filePath);
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }

  // Snapshot for safety
  if (existsSync(filePath)) {
    await copyFile(filePath, `${filePath}.bak`);
  }

  try {
    await writeFile(filePath, content, 'utf-8');
    return { success: true };
  } catch (err) {
    // Rollback if something breaks
    if (existsSync(`${filePath}.bak`)) {
      await copyFile(`${filePath}.bak`, filePath);
    }
    throw err;
  }
}
