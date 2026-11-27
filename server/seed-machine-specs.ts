import { db } from "./db";
import { machineSpecsCatalog } from "@shared/schema";
import { MACHINE_SPECS_CATALOG, resolveCatalogImage } from "./data/machine-specs-catalog";
import { sql, and, eq } from "drizzle-orm";

export async function seedMachineSpecsCatalog() {
  try {
    const existing = await db.select({ count: sql<number>`count(*)` }).from(machineSpecsCatalog);
    const count = Number(existing[0]?.count || 0);

    // Apply image fallback so every entry has an imageUrl (explicit > resolver).
    const catalogWithImages = MACHINE_SPECS_CATALOG.map(e => ({
      ...e,
      imageUrl: e.imageUrl ?? resolveCatalogImage(e.brand, e.machineType, e.capacityLbs ?? null),
    }));
    const catalogSet = new Set(catalogWithImages.map(e => `${e.brand}||${e.model}`));
    const catalogMap = new Map(catalogWithImages.map(e => [`${e.brand}||${e.model}`, e]));

    if (count > 0) {
      const existingRows = await db.select({
        brand: machineSpecsCatalog.brand,
        model: machineSpecsCatalog.model,
        imageUrl: machineSpecsCatalog.imageUrl,
      }).from(machineSpecsCatalog);
      const existingSet = new Set(existingRows.map(m => `${m.brand}||${m.model}`));

      const staleEntries = existingRows.filter(m => !catalogSet.has(`${m.brand}||${m.model}`));
      const newEntries = catalogWithImages.filter(entry => !existingSet.has(`${entry.brand}||${entry.model}`));

      if (staleEntries.length > 0) {
        console.log(`🧹 Removing ${staleEntries.length} stale machine specs entries...`);
        for (const stale of staleEntries) {
          await db.delete(machineSpecsCatalog).where(
            and(eq(machineSpecsCatalog.brand, stale.brand), eq(machineSpecsCatalog.model, stale.model))
          );
        }
      }

      if (newEntries.length > 0) {
        console.log(`📦 Adding ${newEntries.length} new machine specs...`);
        for (let i = 0; i < newEntries.length; i += 10) {
          const batch = newEntries.slice(i, i + 10);
          await db.insert(machineSpecsCatalog).values(batch);
        }
      }

      let imageUpdates = 0;
      for (const row of existingRows) {
        const key = `${row.brand}||${row.model}`;
        const catalogEntry = catalogMap.get(key);
        if (!catalogEntry) continue;
        const newImage = catalogEntry.imageUrl ?? null;
        if (newImage !== row.imageUrl) {
          await db.update(machineSpecsCatalog)
            .set({ imageUrl: newImage })
            .where(and(eq(machineSpecsCatalog.brand, row.brand), eq(machineSpecsCatalog.model, row.model)));
          imageUpdates++;
        }
      }

      if (staleEntries.length === 0 && newEntries.length === 0 && imageUpdates === 0) {
        console.log(`✅ Machine specs catalog already synced (${count} entries)`);
        return;
      }

      const msgs: string[] = [];
      if (staleEntries.length > 0) msgs.push(`removed ${staleEntries.length} stale`);
      if (newEntries.length > 0) msgs.push(`added ${newEntries.length} new`);
      if (imageUpdates > 0) msgs.push(`updated ${imageUpdates} images`);

      const updated = await db.select({ count: sql<number>`count(*)` }).from(machineSpecsCatalog);
      console.log(`✅ Machine specs catalog synced: ${Number(updated[0]?.count || 0)} models (${msgs.join(', ')})`);
      return;
    }

    console.log(`🔧 Seeding machine specs catalog (${catalogWithImages.length} entries)...`);

    for (let i = 0; i < catalogWithImages.length; i += 10) {
      const batch = catalogWithImages.slice(i, i + 10);
      await db.insert(machineSpecsCatalog).values(batch);
    }

    console.log(`✅ Machine specs catalog seeded: ${catalogWithImages.length} models across 15+ brands`);
  } catch (error) {
    console.error("❌ Failed to seed machine specs catalog:", error);
  }
}
