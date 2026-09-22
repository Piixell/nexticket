import { formatInTimeZone } from 'date-fns-tz';

const TIME_ZONE = 'Europe/Rome';

export type SmartInputResult =
    | { ok: true; value: string; displayValue: string }
    | { ok: false; error: string };

export function parseSmartDate(text: string, referenceDate = new Date()): SmartInputResult {
    const input = text.trim();
    const currentMonth = formatInTimeZone(referenceDate, TIME_ZONE, 'MM');
    const currentYear = formatInTimeZone(referenceDate, TIME_ZONE, 'yyyy');
    let dayText: string;
    let monthText: string;
    let yearText: string;

    if (/^\d+$/.test(input)) {
        if (input.length <= 2) {
            [dayText, monthText, yearText] = [input, currentMonth, currentYear];
        } else if (input.length === 4) {
            [dayText, monthText, yearText] = [input.slice(0, 2), input.slice(2), currentYear];
        } else if (input.length === 8) {
            [dayText, monthText, yearText] = [input.slice(0, 2), input.slice(2, 4), input.slice(4)];
        } else {
            return { ok: false, error: 'La data abbreviata è ambigua' };
        }
    } else {
        const parts = input.split('/');
        if (parts.length === 2) {
            [dayText, monthText, yearText] = [parts[0], parts[1], currentYear];
        } else if (parts.length === 3) {
            [dayText, monthText, yearText] = parts;
        } else {
            return { ok: false, error: 'Usa il formato GG/MM/AAAA' };
        }

        if (!/^\d{1,2}$/.test(dayText) || !/^\d{1,2}$/.test(monthText) || !/^\d{4}$/.test(yearText)) {
            return { ok: false, error: 'Usa il formato GG/MM/AAAA' };
        }
    }

    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const candidate = new Date(Date.UTC(year, month - 1, day));

    if (
        candidate.getUTCFullYear() !== year
        || candidate.getUTCMonth() !== month - 1
        || candidate.getUTCDate() !== day
    ) {
        return { ok: false, error: 'La data inserita non esiste' };
    }

    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    const yyyy = String(year).padStart(4, '0');
    return {
        ok: true,
        value: `${yyyy}-${mm}-${dd}`,
        displayValue: `${dd}/${mm}/${yyyy}`,
    };
}

export function parseSmartQuarterTime(text: string): SmartInputResult {
    const input = text.trim();
    let hourText: string;
    let minuteText: string;

    if (/^\d{1,2}$/.test(input)) {
        [hourText, minuteText] = [input, '00'];
    } else if (/^\d{3}$/.test(input)) {
        [hourText, minuteText] = [input.slice(0, 1), input.slice(1)];
    } else if (/^\d{4}$/.test(input)) {
        [hourText, minuteText] = [input.slice(0, 2), input.slice(2)];
    } else {
        const match = /^(\d{1,2}):(\d{2})$/.exec(input);
        if (!match) return { ok: false, error: 'Usa il formato HH:mm' };
        [, hourText, minuteText] = match;
    }

    const hour = Number(hourText);
    const minute = Number(minuteText);
    if (hour < 0 || hour > 23 || ![0, 15, 30, 45].includes(minute)) {
        return { ok: false, error: 'L’orario deve usare quarti d’ora: 00, 15, 30 o 45' };
    }

    const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    return { ok: true, value, displayValue: value };
}

export function formatSmartDateValue(value: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

export function smartValueFromDate(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function dateFromSmartValue(value: string): Date | undefined {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return undefined;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const candidate = new Date(year, month - 1, day, 12, 0, 0);
    if (
        candidate.getFullYear() !== year
        || candidate.getMonth() !== month - 1
        || candidate.getDate() !== day
    ) {
        return undefined;
    }
    return candidate;
}

export function commitSmartInput(
    text: string,
    kind: 'date' | 'quarter-time',
    referenceDate = new Date()
) {
    const result = kind === 'date'
        ? parseSmartDate(text, referenceDate)
        : parseSmartQuarterTime(text);

    return result.ok
        ? { valid: true as const, value: result.value, text: result.displayValue, error: null }
        : { valid: false as const, value: null, text, error: result.error };
}

export function assertSmartFieldsValid(fields: Record<string, boolean>): void {
    const invalidLabel = Object.entries(fields).find(([, valid]) => !valid)?.[0];
    if (invalidLabel) throw new Error(`Controlla il campo ${invalidLabel}`);
}
