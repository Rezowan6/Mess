import type { InvalidationContext } from "@/shared/types/invalidation.types";
import type { IPaginationParams } from "@/shared/types/pagination.types";
export const khalaBill = {
  all: ({ tenantId }: InvalidationContext) => ["khala-bill", tenantId] as const,
  list: ({ tenantId, ...params }: InvalidationContext & Partial<IPaginationParams>) => ["khala-bill", tenantId, "list", params] as const,
  getById: ({ tenantId, userId }: InvalidationContext & { userId: number }) => ["khala-bill", tenantId, "member-history", userId] as const,
  deleted: ({ tenantId }: InvalidationContext) => ["khala-bill", tenantId, "deleted"] as const,
};
