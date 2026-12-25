import type { MovieRecord } from '../../../../lib/interfaces';
import type { MovieLifecycleStatus } from '../../../../lib/interfaces/movie-summary';

export function dateOnly(value: string): string {
    return value.slice(0, 10);
}

export function todayInTheatre(now = new Date()): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/London',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
}

export function movieStartDate(movie: MovieRecord, today = todayInTheatre()): string {
    return movie.startDate ?? (dateOnly(movie.releaseDate) > today ? dateOnly(movie.releaseDate) : today);
}

export function isMovieScheduleDateAllowed(
    movie: MovieRecord,
    date: string,
    today = todayInTheatre(),
): boolean {
    const releaseDate = dateOnly(movie.releaseDate);

    return (
        date >= movieStartDate(movie, today) &&
        (movie.runEndDate === undefined || date <= movie.runEndDate) &&
        (date >= releaseDate || movie.preSalesEligible === true)
    );
}

export function movieLifecycleStatus(
    movie: MovieRecord,
    hasUpcomingScreenings: boolean,
    today = todayInTheatre(),
): MovieLifecycleStatus {
    if (movie.runEndDate && today > movie.runEndDate) return 'Ended';

    if (dateOnly(movie.releaseDate) > today) {
        return movie.preSalesEligible && hasUpcomingScreenings
            ? 'Coming Soon (Pre-Sales Open)'
            : 'Coming Soon (No Showtimes Yet)';
    }

    return 'Now Showing';
}
