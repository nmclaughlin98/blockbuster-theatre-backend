export interface MovieCollectionRecord {
    collectionId: string;
    collectionName: string;
    description: string;
    posterUrl: string;
    heroImageUrl: string;
    movieIds: string[];
    isActive?: boolean;
    lastUpdated?: string;
}
