import type { MovieCollectionRecord } from '../../../../lib/interfaces';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeMovieCollectionRecord(value: unknown): MovieCollectionRecord | undefined {
    if (!isRecord(value)) return undefined;

    const collectionName = value.collectionName ?? value.name;
    const heroImageUrl = value.heroImageUrl ?? value.backdropUrl;

    if (
        typeof value.collectionId !== 'string' ||
        !/^\d+$/.test(value.collectionId) ||
        typeof collectionName !== 'string' ||
        typeof value.description !== 'string' ||
        typeof value.posterUrl !== 'string' ||
        typeof heroImageUrl !== 'string' ||
        !Array.isArray(value.movieIds) ||
        !value.movieIds.every((id) => typeof id === 'string' && /^\d+$/.test(id)) ||
        (value.isActive !== undefined && typeof value.isActive !== 'boolean') ||
        (value.lastUpdated !== undefined && typeof value.lastUpdated !== 'string')
    ) {
        return undefined;
    }

    return {
        collectionId: value.collectionId,
        collectionName,
        description: value.description,
        posterUrl: value.posterUrl,
        heroImageUrl,
        movieIds: value.movieIds,
        ...(value.isActive !== undefined && { isActive: value.isActive }),
        ...(value.lastUpdated !== undefined && { lastUpdated: value.lastUpdated }),
    };
}
