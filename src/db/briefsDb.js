import Dexie from 'dexie';

export const db = new Dexie('BriefReadyDB');

db.version(1).stores({
  briefs: 'id, updatedAt, createdAt, title',
});

export async function saveBriefRecord(record) {
  const now = new Date().toISOString();
  const payload = {
    ...record,
    updatedAt: now,
    createdAt: record.createdAt || now,
  };
  await db.briefs.put(payload);
  return payload;
}

export async function deleteBriefRecord(id) {
  await db.briefs.delete(id);
}

export async function clearAllBriefs() {
  await db.briefs.clear();
}
