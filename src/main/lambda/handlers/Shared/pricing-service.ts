import {
    DynamoDBDocumentClient,
    GetCommand,
    QueryCommand,
    ScanCommand,
    type NativeAttributeValue,
} from '@aws-sdk/lib-dynamodb';
import { createDynamoDBClient } from './dynamodb-client';
import { addShowtimeIds, listShowtimesForDate } from '../utils/showtime-ids';
import { isMovieScheduleDateAllowed, movieLifecycleStatus } from '../utils/movie-lifecycle';
import { getMovieShowtimes, getMovieShowtimesForMovies } from '../utils/movie-schedule-service';
import type {
    MovieRecord,
    OfferRecord,
    MovieShowtimes,
    PricingRecord,
    PricingTier,
    ScreenedShowtime,
} from '../../../../lib/interfaces';
import { isMovieRecord, isMovieShowtimes } from '../utils/movie-validation';
import { getMaxTickets } from './max-tickets-service';

const docClient = DynamoDBDocumentClient.from(createDynamoDBClient());
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

type UnknownRecord = Record<string, unknown>;
type DdbKey = Record<string, NativeAttributeValue>;

export class PricingServiceError extends Error {
    constructor(
        public readonly statusCode: number,
        message: string,
    ) {
        super(message);
        this.name = 'PricingServiceError';
    }
}

function isScreen(value: unknown): value is ScreenedShowtime['screen'] {
    return value === '1' || value === '2' || value === '3' || value === '4' || value === '5'
        || value === '6' || value === '7' || value === '8';
}

export interface ShowtimeSelection {
    day: string;
    time: string;
    screen?: ScreenedShowtime['screen'];
}

export interface ResolvedPricing {
    movieId: string;
    movieTitle: string;
    offerId?: string;
    offerTitle?: string;
    showtime: ShowtimeSelection;
    pricing: PricingRecord;
}

export interface TicketRequest {
    tierId: string;
    quantity: number;
}

function isRecord(value: unknown): value is UnknownRecord {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isShowtimes(value: unknown): value is MovieShowtimes {
    return isMovieShowtimes(value) && Object.keys(value).every((day) => DAYS.includes(day));
}

export function isOfferRecord(value: unknown): value is OfferRecord {
    return (
        isRecord(value) &&
        typeof value.offerId === 'string' &&
        value.offerId.length > 0 &&
        typeof value.title === 'string' &&
        typeof value.tagline === 'string' &&
        typeof value.priceDescription === 'string' &&
        typeof value.ctaLabel === 'string' &&
        typeof value.featuredMovieId === 'string' &&
        /^\d+$/.test(value.featuredMovieId) &&
        typeof value.pricingId === 'string' &&
        value.pricingId.length > 0 &&
        typeof value.isActive === 'boolean' &&
        (value.displayLabel === undefined ||
            (typeof value.displayLabel === 'string' && value.displayLabel.length > 0)) &&
        (value.overrideShowtimes === undefined || isShowtimes(value.overrideShowtimes))
    );
}

function isPricingTier(value: unknown): value is PricingTier {
    return (
        isRecord(value) &&
        typeof value.id === 'string' &&
        value.id.length > 0 &&
        typeof value.label === 'string' &&
        typeof value.description === 'string' &&
        typeof value.price === 'number' &&
        Number.isFinite(value.price) &&
        value.price >= 0 &&
        Math.abs(value.price * 100 - Math.round(value.price * 100)) < 1e-7
    );
}

export function isPricingRecord(value: unknown): value is PricingRecord {
    return (
        isRecord(value) &&
        typeof value.pricingId === 'string' &&
        value.pricingId.length > 0 &&
        typeof value.name === 'string' &&
        value.name.length > 0 &&
        value.currency === 'GBP' &&
        Array.isArray(value.ticketTiers) &&
        value.ticketTiers.length > 0 &&
        value.ticketTiers.every(isPricingTier) &&
        new Set(value.ticketTiers.map((tier) => tier.id)).size === value.ticketTiers.length
    );
}

function requiredTableName(name: string): string {
    const tableName = process.env[name];

    if (!tableName) {
        throw new PricingServiceError(500, `${name} is not configured.`);
    }

    return tableName;
}

function parseSelection(value: unknown): {
    movieId?: string;
    offerId?: string;
    date?: string;
    showtime: ShowtimeSelection;
} {
    if (!isRecord(value)) {
        throw new PricingServiceError(400, 'A JSON request object is required.');
    }

    if (
        Object.keys(value).some((key) => !['movieId', 'offerId', 'showtime', 'tickets', 'date'].includes(key))
    ) {
        throw new PricingServiceError(
            400,
            'Only movieId or offerId, showtime, optional date, and tickets are accepted.',
        );
    }

    const hasMovieId = value.movieId !== undefined;
    const hasOfferId = value.offerId !== undefined;

    if (hasMovieId === hasOfferId) {
        throw new PricingServiceError(400, 'Provide exactly one of movieId or offerId.');
    }

    let movieId: string | undefined;
    let offerId: string | undefined;

    if (hasMovieId) {
        const rawMovieId = value.movieId;
        movieId =
            typeof rawMovieId === 'number' && Number.isSafeInteger(rawMovieId)
                ? String(rawMovieId)
                : typeof rawMovieId === 'string'
                  ? rawMovieId
                  : undefined;

        if (!movieId || !/^\d+$/.test(movieId)) {
            throw new PricingServiceError(400, 'movieId must be a numeric movie ID.');
        }
    } else if (typeof value.offerId === 'string' && value.offerId.trim()) {
        offerId = value.offerId.trim();
    } else {
        throw new PricingServiceError(400, 'offerId must be a non-empty string.');
    }

    if (!isRecord(value.showtime)) {
        throw new PricingServiceError(400, 'showtime with day and time is required.');
    }

    const { day, time, screen } = value.showtime;

    if (Object.keys(value.showtime).some((key) => !['day', 'time', 'screen'].includes(key))) {
        throw new PricingServiceError(400, 'showtime only accepts day, time, and optional screen.');
    }

    if (
        typeof day !== 'string' ||
        !DAYS.includes(day) ||
        typeof time !== 'string' ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ||
        (screen !== undefined && !isScreen(screen))
    ) {
        throw new PricingServiceError(
            400,
            'showtime.day must be a weekday name, showtime.time must use HH:mm, and showtime.screen must be 1-5 when supplied.',
        );
    }

    let date: string | undefined;

    if (value.date !== undefined) {
        if (
            typeof value.date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(value.date) ||
            Number.isNaN(new Date(`${value.date}T00:00:00.000Z`).getTime()) ||
            new Date(`${value.date}T00:00:00.000Z`).toISOString().slice(0, 10) !== value.date
        ) {
            throw new PricingServiceError(400, 'date must be a valid YYYY-MM-DD date.');
        }

        date = value.date;
    }

    return {
        movieId,
        offerId,
        date,
        showtime: { day, time, ...(isScreen(screen) && { screen }) },
    };
}

async function getMovie(movieId: string, requireVisible = true): Promise<MovieRecord> {
    const result = await docClient.send(
        new QueryCommand({
            TableName: requiredTableName('TABLE_NAME'),
            KeyConditionExpression: 'tmdbId = :tmdbId',
            ExpressionAttributeValues: { ':tmdbId': movieId },
            Limit: 2,
            ConsistentRead: true,
        }),
    );

    const items = result.Items ?? [];

    if (items.length > 1) {
        throw new PricingServiceError(409, 'Multiple movie records match this ID.');
    }

    const movie = items[0];

    if (!movie) {
        throw new PricingServiceError(404, 'Active movie not found.');
    }

    if (!isMovieRecord(movie)) throw new Error('DynamoDB returned an invalid movie record.');

    if (requireVisible && !movie.visible) {
        throw new PricingServiceError(404, 'Active movie not found.');
    }

    return movie;
}

async function getOffer(offerId: string): Promise<OfferRecord> {
    const result = await docClient.send(
        new GetCommand({
            TableName: requiredTableName('OFFERS_TABLE_NAME'),
            Key: { offerId },
            ConsistentRead: true,
        }),
    );

    if (!result.Item) {
        throw new PricingServiceError(404, 'Active offer not found.');
    }

    if (!isOfferRecord(result.Item)) throw new Error('DynamoDB returned an invalid offer record.');

    if (!result.Item.isActive) throw new PricingServiceError(404, 'Active offer not found.');

    return result.Item;
}

async function getPricing(pricingId: string): Promise<PricingRecord> {
    const result = await docClient.send(
        new GetCommand({
            TableName: requiredTableName('PRICING_TABLE_NAME'),
            Key: { pricingId },
            ConsistentRead: true,
        }),
    );

    if (!isPricingRecord(result.Item)) {
        throw new Error(`Pricing record ${pricingId} is missing or invalid.`);
    }

    return result.Item;
}

async function validateScheduledTime(
    movie: MovieRecord,
    offer: OfferRecord | undefined,
    showtime: ShowtimeSelection,
    date?: string,
): Promise<ShowtimeSelection> {
    const offerMatches = offer?.overrideShowtimes?.[showtime.day]?.filter(
        (entry) =>
            entry.time === showtime.time &&
            (showtime.screen === undefined || entry.screen === showtime.screen),
    );

    if (offer?.overrideShowtimes !== undefined && !offerMatches?.length) {
        throw new PricingServiceError(400, 'The selected showtime is not available.');
    }

    if (date) {
        if (!isMovieScheduleDateAllowed(movie, date)) {
            throw new PricingServiceError(400, 'The selected showtime is not available.');
        }

        if (offer?.overrideShowtimes !== undefined) {
            await addShowtimeIds(movie.tmdbId, offer.overrideShowtimes, date, 'OFFER');
        }

        const showtimes = await listShowtimesForDate(date);
        const matchingRecord = showtimes.find(
            (record) =>
                record.movieId === movie.tmdbId &&
                record.day === showtime.day &&
                record.time === showtime.time &&
                isScreen(record.screen) &&
                (showtime.screen === undefined || record.screen === showtime.screen) &&
                record.status !== 'CANCELLED' &&
                record.status !== 'CLOSING',
        );

        if (!matchingRecord) {
            throw new PricingServiceError(400, 'The selected showtime is not available.');
        }

        return {
            ...showtime,
            screen: showtime.screen ?? matchingRecord.screen,
        };
    }

    if (offerMatches?.length) {
        return { ...showtime, screen: showtime.screen ?? offerMatches[0].screen };
    }

    const movieShowtimes = await getMovieShowtimes(movie);
    const matches = movieShowtimes[showtime.day]?.filter(
        (entry) =>
            entry.time === showtime.time &&
            (showtime.screen === undefined || entry.screen === showtime.screen),
    );

    if (!matches?.length) {
        throw new PricingServiceError(400, 'The selected showtime is not available.');
    }

    return { ...showtime, screen: showtime.screen ?? matches[0].screen };
}

function standardPricingId(showtime: ShowtimeSelection): string {
    if (showtime.day === 'Tuesday') return 'CRAZY_TUESDAY_RATES';

    const isWeekday = DAYS.slice(0, 5).includes(showtime.day);

    return isWeekday && showtime.time < '17:00' ? 'OFF_PEAK_RATES' : 'STANDARD_RATES';
}

export async function resolvePricing(value: unknown): Promise<ResolvedPricing> {
    const request = parseSelection(value);
    const offer = request.offerId ? await getOffer(request.offerId) : undefined;
    const movieId = offer?.featuredMovieId ?? request.movieId!;
    const movie = offer ? await getMovie(movieId, false) : await getMovie(movieId);
    const showtime = await validateScheduledTime(movie, offer, request.showtime, request.date);

    const pricingId = offer?.pricingId ?? standardPricingId(request.showtime);
    const pricing = await getPricing(pricingId);

    return {
        movieId,
        movieTitle: movie.title,
        ...(offer && { offerId: offer.offerId, offerTitle: offer.title }),
        showtime,
        pricing,
    };
}

function parseTicketRequest(value: unknown): TicketRequest[] {
    if (!Array.isArray(value) || value.length === 0) {
        throw new PricingServiceError(400, 'tickets must be a non-empty array.');
    }

    const seen = new Set<string>();

    return value.map((ticket) => {
        if (!isRecord(ticket)) {
            throw new PricingServiceError(
                400,
                'Each ticket must include a tierId and a positive integer quantity.',
            );
        }

        if (Object.keys(ticket).some((key) => !['tierId', 'quantity'].includes(key))) {
            throw new PricingServiceError(400, 'Ticket items only accept tierId and quantity.');
        }

        if (
            typeof ticket.tierId !== 'string' ||
            !ticket.tierId.trim() ||
            !Number.isSafeInteger(ticket.quantity) ||
            (ticket.quantity as number) < 1
        ) {
            throw new PricingServiceError(
                400,
                'Each ticket must include a tierId and a positive integer quantity.',
            );
        }

        const tierId = ticket.tierId.trim();

        if (seen.has(tierId)) {
            throw new PricingServiceError(400, `Ticket tier ${tierId} was provided more than once.`);
        }

        seen.add(tierId);

        return { tierId, quantity: ticket.quantity as number };
    });
}

export async function validateCheckout(value: unknown): Promise<{
    movieId: string;
    movieTitle: string;
    offerId?: string;
    offerTitle?: string;
    pricingId: string;
    pricingName: string;
    currency: 'GBP';
    showtime: ShowtimeSelection;
    tickets: Array<TicketRequest & { label: string; unitPrice: number; subtotal: number }>;
    total: number;
}> {
    if (!isRecord(value)) {
        throw new PricingServiceError(400, 'A JSON request object is required.');
    }

    if (
        Object.keys(value).some((key) => !['movieId', 'offerId', 'showtime', 'tickets', 'date'].includes(key))
    ) {
        throw new PricingServiceError(
            400,
            'Only movieId or offerId, showtime, optional date, and tickets are accepted.',
        );
    }

    const tickets = parseTicketRequest(value.tickets);
    const ticketCount = tickets.reduce((total, ticket) => total + ticket.quantity, 0);
    const maxTickets = await getMaxTickets();

    if (!Number.isSafeInteger(ticketCount) || ticketCount > maxTickets) {
        throw new PricingServiceError(400, `A maximum of ${maxTickets} tickets can be booked at once.`);
    }

    const selected = await resolvePricing(value);
    const tiers = new Map(selected.pricing.ticketTiers.map((tier) => [tier.id, tier]));
    let totalPence = 0;
    const pricedTickets = tickets.map((ticket) => {
        const tier = tiers.get(ticket.tierId);

        if (!tier) {
            throw new PricingServiceError(400, `Unknown ticket tier: ${ticket.tierId}.`);
        }

        const unitPricePence = Math.round(tier.price * 100);
        const subtotalPence = unitPricePence * ticket.quantity;

        if (!Number.isSafeInteger(subtotalPence) || !Number.isSafeInteger(totalPence + subtotalPence)) {
            throw new PricingServiceError(400, 'The requested checkout total is too large.');
        }

        totalPence += subtotalPence;

        return {
            ...ticket,
            label: tier.label,
            unitPrice: unitPricePence / 100,
            subtotal: subtotalPence / 100,
        };
    });

    return {
        movieId: selected.movieId,
        movieTitle: selected.movieTitle,
        ...(selected.offerId && { offerId: selected.offerId, offerTitle: selected.offerTitle }),
        pricingId: selected.pricing.pricingId,
        pricingName: selected.pricing.name,
        currency: 'GBP',
        showtime: selected.showtime,
        tickets: pricedTickets,
        total: totalPence / 100,
    };
}

export type FilmSelection =
    | {
          type: 'movie';
          id: string;
          movieId: number;
          title: string;
          label: string;
      }
    | {
          type: 'offer';
          id: string;
          offerId: string;
          title: string;
          label: string;
          tagline: string;
          priceDescription: string;
          ctaLabel: string;
          displayLabel?: string;
          featuredMovieId: string;
          pricingId: string;
          overrideShowtimes: MovieShowtimes;
      };

export async function listFilmSelections(date?: string): Promise<FilmSelection[]> {
    const tableName = requiredTableName('TABLE_NAME');
    const offersTableName = requiredTableName('OFFERS_TABLE_NAME');
    const movies: MovieRecord[] = [];
    let movieStartKey: DdbKey | undefined;

    do {
        const result = await docClient.send(
            new QueryCommand({
                TableName: tableName,
                IndexName: 'GSI1',
                KeyConditionExpression: 'GSI1PK = :movie',
                ExpressionAttributeValues: { ':movie': 'MOVIE' },
                ExclusiveStartKey: movieStartKey,
            }),
        );

        for (const item of result.Items ?? []) {
            if (!isMovieRecord(item)) {
                throw new Error('DynamoDB returned an invalid movie record.');
            }

            if (!item.visible) continue;

            movies.push(item);
        }

        movieStartKey = result.LastEvaluatedKey;
    } while (movieStartKey);

    const showtimesByMovie = await getMovieShowtimesForMovies(movies);
    const bookableMovies = movies.filter((movie) => {
        const lifecycleStatus = movieLifecycleStatus(
            movie,
            Object.keys(showtimesByMovie.get(movie.tmdbId) ?? {}).length > 0,
        );

        return lifecycleStatus === 'Now Showing' || lifecycleStatus === 'Coming Soon (Pre-Sales Open)';
    });

    const offers: OfferRecord[] = [];
    let offerStartKey: DdbKey | undefined;
    do {
        const result = await docClient.send(
            new ScanCommand({
                TableName: offersTableName,
                ExclusiveStartKey: offerStartKey,
            }),
        );

        for (const item of result.Items ?? []) {
            if (!isOfferRecord(item)) {
                throw new Error('DynamoDB returned an invalid offer record.');
            }

            if (item.isActive) offers.push(item);
        }

        offerStartKey = result.LastEvaluatedKey;
    } while (offerStartKey);

    const selections: FilmSelection[] = bookableMovies.map((movie) => ({
        type: 'movie',
        id: movie.tmdbId,
        movieId: Number(movie.tmdbId),
        title: movie.title,
        label: movie.title,
    }));

    for (const offer of offers) {
        selections.push({
            type: 'offer',
            id: offer.offerId,
            offerId: offer.offerId,
            title: offer.title,
            label: offer.displayLabel ?? `OFFER ${offer.title}`,
            tagline: offer.tagline,
            priceDescription: offer.priceDescription,
            ctaLabel: offer.ctaLabel,
            ...(offer.displayLabel !== undefined && { displayLabel: offer.displayLabel }),
            featuredMovieId: offer.featuredMovieId,
            pricingId: offer.pricingId,
            overrideShowtimes: await addShowtimeIds(
                offer.featuredMovieId,
                offer.overrideShowtimes ?? {},
                date,
                'OFFER',
            ),
        });
    }

    return selections.sort((left, right) => left.label.localeCompare(right.label));
}
