import type {
    MovieData,
    MovieDetail,
    MovieRecord,
    MovieSummary,
    MovieShowtimes,
    TmdbCrewMember,
    TmdbMovieResponse,
} from '../../../../lib/interfaces';
import { TMDB_MOVIE_METADATA_OVERRIDES } from './movie-metadata-overrides';
import { movieLifecycleStatus, movieStartDate, todayInTheatre } from './movie-lifecycle';
import { getMovieShowtimes, getMovieShowtimesForMovies } from './movie-schedule-service';

function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function isValidSlug(value: string): boolean {
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function checkIsComingSoon(releaseDateString: string): boolean {
    const releaseDate = new Date(releaseDateString);
    const dateToday = new Date();

    return dateToday < releaseDate;
}

export function originalTmdbImageUrl(url: string): string {
    return url.replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)[^/]+(?=\/)/, '$1original');
}

/**
 * Projects a stored movie into the compact now-showing list shape.
 * @param movie Stored movie record.
 * @returns Movie summary with a date-only release date.
 */
function projectSummaryWithShowtimes(movie: MovieRecord, showtimes: MovieShowtimes): MovieSummary {
    const lifecycleStatus = movieLifecycleStatus(movie, Object.keys(showtimes).length > 0);

    return {
        slug: movie.slug,
        sortTitle: movie.sortTitle ?? movie.title,
        movieId: Number(movie.tmdbId),
        title: movie.title,
        visible: movie.visible,
        isComingSoon: lifecycleStatus.startsWith('Coming Soon'),
        lifecycleStatus,
        isCarousel: movie.isCarousel ?? false,
        trailer: movie.trailer,
        synopsis: movie.synopsis,
        tagline: movie.tagline,
        still: originalTmdbImageUrl(movie.still),
        poster: originalTmdbImageUrl(movie.poster),
        rating: movie.rating,
        runtime: movie.runtime,
        genres: movie.genres,
        mainGenre: movie.mainGenre,
        releaseDate: movie.releaseDate.slice(0, 10),
        startDate: movieStartDate(movie),
        ...(movie.runEndDate && { runEndDate: movie.runEndDate }),
        preSalesEligible: movie.preSalesEligible ?? false,
        score: movie.score,
        showtimes,
    };
}

export async function projectMovieSummary(movie: MovieRecord, date?: string): Promise<MovieSummary> {
    return projectSummaryWithShowtimes(movie, await getMovieShowtimes(movie, date));
}

export async function projectMovieSummaries(movies: MovieRecord[], date?: string): Promise<MovieSummary[]> {
    const showtimesByMovie = await getMovieShowtimesForMovies(movies, date);

    return movies.map((movie) =>
        projectSummaryWithShowtimes(movie, showtimesByMovie.get(movie.tmdbId) ?? {}),
    );
}

/**
 * Projects a stored movie into the full movie-detail response shape.
 * @param movie Stored movie record.
 * @param date Optional date to filter showtimes.
 * @returns Full movie detail, including the primary genre.
 */
export async function projectMovieDetail(movie: MovieRecord, date?: string): Promise<MovieDetail> {
    const showtimes = await getMovieShowtimes(movie, date);
    const lifecycleStatus = movieLifecycleStatus(movie, Object.keys(showtimes).length > 0);

    return {
        slug: movie.slug,
        sortTitle: movie.sortTitle ?? movie.title,
        movieId: Number(movie.tmdbId),
        title: movie.title,
        visible: movie.visible,
        isComingSoon: lifecycleStatus.startsWith('Coming Soon'),
        lifecycleStatus,
        genres: movie.genres,
        mainGenre: movie.mainGenre,
        rating: movie.rating,
        score: movie.score,
        runtime: movie.runtime,
        releaseDate: movie.releaseDate,
        startDate: movieStartDate(movie),
        ...(movie.runEndDate && { runEndDate: movie.runEndDate }),
        preSalesEligible: movie.preSalesEligible ?? false,
        poster: originalTmdbImageUrl(movie.poster),
        still: originalTmdbImageUrl(movie.still),
        starring: movie.starring,
        director: movie.director,
        synopsis: movie.synopsis,
        tagline: movie.tagline,
        trailer: movie.trailer,
        showtimes,
    };
}

/**
 * Converts a TMDB movie response into the shape stored by the application.
 * @param tmdbMovieResponse Validated TMDB movie response.
 * @param isComingSoon Whether the imported movie should be marked as upcoming.
 * @param scheduling Scheduling information for the movie.
 * @returns Movie data ready to persist.
 */
export function projectTmdb(
    tmdbMovieResponse: TmdbMovieResponse,
    isComingSoon?: boolean,
    scheduling: {
        startDate?: string;
        runEndDate?: string;
        preSalesEligible?: boolean;
    } = {},
): MovieData {
    const metadataOverride = TMDB_MOVIE_METADATA_OVERRIDES[tmdbMovieResponse.id];
    const title = metadataOverride?.title || tmdbMovieResponse.title || 'Untitled';
    const generatedSlug = slugify(metadataOverride?.slug || tmdbMovieResponse.title || '');
    const slug = isValidSlug(generatedSlug) ? generatedSlug : String(tmdbMovieResponse.id);
    const genres = tmdbMovieResponse.genres?.map((genre) => genre.name) ?? [];
    const cast = tmdbMovieResponse.credits?.cast ?? [];
    const crew = tmdbMovieResponse.credits?.crew ?? [];
    const starring = cast
        .slice(0, 10)
        .map((member) => member.name)
        .filter((name): name is string => typeof name === 'string');

    const director =
        crew
            .filter(
                (member): member is TmdbCrewMember & { name: string } =>
                    member.job === 'Director' &&
                    typeof member.name === 'string' &&
                    Boolean(member.name.trim()),
            )
            .slice(0, 3)
            .map((member) => member.name.trim())
            .join(', ') || 'Unknown';

    const score = tmdbMovieResponse.vote_average ? Number(tmdbMovieResponse.vote_average.toFixed(1)) : 0;
    const releaseDate = tmdbMovieResponse.release_date
        ? `${tmdbMovieResponse.release_date}T00:00:00.000Z`
        : '';

    const today = todayInTheatre();
    const releaseDateOnly = releaseDate.slice(0, 10);
    const trailerKey = tmdbMovieResponse.videos?.results?.find(
        (video) => video.site === 'YouTube' && video.type === 'Trailer' && video.key,
    )?.key;

    const ukRelease = tmdbMovieResponse.release_dates?.results?.find(
        (release) => release.iso_3166_1 === 'GB',
    );

    const rating = ukRelease?.release_dates?.[0]?.certification || 'PG';

    return {
        slug,
        sortTitle: metadataOverride?.sortTitle || title,
        movieId: tmdbMovieResponse.id,
        title,
        genres,
        mainGenre: genres[0] ?? 'Uncategorized',
        rating,
        score,
        runtime: tmdbMovieResponse.runtime || 0,
        releaseDate,
        startDate: scheduling.startDate ?? (releaseDateOnly > today ? releaseDateOnly : today),
        ...(scheduling.runEndDate && { runEndDate: scheduling.runEndDate }),
        preSalesEligible: scheduling.preSalesEligible ?? false,
        visible: true,
        isCarousel: false,
        isComingSoon: isComingSoon ?? checkIsComingSoon(tmdbMovieResponse.release_date || ''),
        starring,
        director,
        synopsis: tmdbMovieResponse.overview || '',
        tagline: tmdbMovieResponse.tagline || '',
        still: tmdbMovieResponse.backdrop_path
            ? `https://image.tmdb.org/t/p/original${tmdbMovieResponse.backdrop_path}`
            : '',
        trailer: trailerKey ? `https://www.youtube-nocookie.com/embed/${trailerKey}?rel=0` : '',
        poster: tmdbMovieResponse.poster_path
            ? `https://image.tmdb.org/t/p/original${tmdbMovieResponse.poster_path}`
            : '',
    };
}
