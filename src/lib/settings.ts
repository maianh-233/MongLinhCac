import { prisma } from "./prisma";

export async function getSettings() {
  return prisma.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}

/** Số truyện ghim tối đa hiện ở mục "Truyện đề cử" trên trang chủ */
export const FEATURED_LIMIT = 6;
