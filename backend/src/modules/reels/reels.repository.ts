import { prisma } from "../../database/prisma.js";
import type { ReelStatus } from "../../generated/prisma/enums.js";
import type {
  ReelRecord,
  ReelsQueryInput,
  PaginatedReelsResult,
  UpdateReelInput,
} from "./reels.types.js";

/**
 * Finds an existing Reel for a specific user using its normalized URL.
 *
 * Backed by composite unique constraint: @@unique([userId, normalizedUrl])
 */
export async function findReelByNormalizedUrl(
  userId: string,
  normalizedUrl: string,
): Promise<ReelRecord | null> {
  return prisma.reel.findUnique({
    where: {
      userId_normalizedUrl: {
        userId,
        normalizedUrl,
      },
    },
  });
}

/**
 * Inserts a new Reel record for the user.
 */
export async function createReel(data: {
  userId: string;
  url: string;
  normalizedUrl: string;
  caption?: string | null | undefined;
  thumbnailUrl?: string | null | undefined;
}): Promise<ReelRecord> {
  return prisma.reel.create({
    data: {
      userId: data.userId,
      url: data.url,
      normalizedUrl: data.normalizedUrl,
      caption: data.caption ?? null,
      thumbnailUrl: data.thumbnailUrl ?? null,
    },
  });
}

/**
 * Retrieves a single Reel by its primary key ID, strictly enforcing user ownership.
 * Includes assigned Category and Collection summaries for detail views.
 *
 * Backed by composite unique index: @@unique([id, userId])
 */
export async function findReelByIdAndUserId(
  id: string,
  userId: string,
): Promise<ReelRecord | null> {
  const row = await prisma.reel.findUnique({
    where: {
      id_userId: {
        id,
        userId,
      },
    },
    include: {
      categories: {
        select: {
          category: {
            select: { id: true, name: true },
          },
        },
      },
      collections: {
        select: {
          collection: {
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.userId,
    url: row.url,
    normalizedUrl: row.normalizedUrl,
    caption: row.caption,
    thumbnailUrl: row.thumbnailUrl,
    status: row.status,
    availabilityStatus: row.availabilityStatus,
    savedAt: row.savedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    categories: row.categories.map((entry) => entry.category),
    collections: row.collections.map((entry) => entry.collection),
  };
}

/**
 * Retrieves a paginated list of Reels with multi-criteria filtering
 * and sorting, executing count and query in an atomic transaction.
 */
export async function findReelsPaginated(
  userId: string,
  query: ReelsQueryInput,
): Promise<PaginatedReelsResult> {
  const { page, limit, status, categoryId, collectionId, q, sortBy, order } =
    query;
  const skip = (page - 1) * limit;

  // Build type-safe where clause
  const where: any = {
    userId,
  };

  if (status) {
    where.status = status;
  }

  if (categoryId) {
    where.categories = {
      some: {
        categoryId,
        userId,
      },
    };
  }

  if (collectionId) {
    where.collections = {
      some: {
        collectionId,
        userId,
      },
    };
  }

  if (q) {
    where.OR = [
      { caption: { contains: q, mode: "insensitive" } },
      { normalizedUrl: { contains: q, mode: "insensitive" } },
      {
        notes: {
          some: {
            content: { contains: q, mode: "insensitive" },
          },
        },
      },
      {
        categories: {
          some: {
            userId,
            category: {
              name: { contains: q, mode: "insensitive" },
            },
          },
        },
      },
    ];
  }

  const [totalItems, rows] = await prisma.$transaction([
    prisma.reel.count({ where }),
    prisma.reel.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        [sortBy]: order,
      },
      include: {
        categories: {
          select: {
            category: {
              select: { id: true, name: true },
            },
          },
        },
      },
    }),
  ]);

  const items: ReelRecord[] = rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    url: row.url,
    normalizedUrl: row.normalizedUrl,
    caption: row.caption,
    thumbnailUrl: row.thumbnailUrl,
    status: row.status,
    availabilityStatus: row.availabilityStatus,
    savedAt: row.savedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    categories: row.categories.map((entry) => entry.category),
  }));

  const totalPages = Math.ceil(totalItems / limit) || 1;

  return {
    items,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

/**
 * Updates mutable fields of an existing Reel, strictly enforcing user ownership.
 *
 * Explicitly constructs the update payload to satisfy tsconfig's exactOptionalPropertyTypes.
 */
export async function updateReelByIdAndUserId(
  id: string,
  userId: string,
  data: UpdateReelInput,
): Promise<ReelRecord> {
  const updateData: {
    caption?: string | null;
    thumbnailUrl?: string | null;
    status?: ReelStatus;
  } = {};

  if (data.caption !== undefined) {
    updateData.caption = data.caption;
  }
  if (data.thumbnailUrl !== undefined) {
    updateData.thumbnailUrl = data.thumbnailUrl;
  }
  if (data.status !== undefined) {
    updateData.status = data.status;
  }

  return prisma.reel.update({
    where: {
      id_userId: {
        id,
        userId,
      },
    },
    data: updateData,
  });
}

/**
 * Deletes a Reel by ID and User ID. Cascades to notes, categories, and collection links.
 */
export async function deleteReelByIdAndUserId(
  id: string,
  userId: string,
): Promise<ReelRecord> {
  return prisma.reel.delete({
    where: {
      id_userId: {
        id,
        userId,
      },
    },
  });
}
