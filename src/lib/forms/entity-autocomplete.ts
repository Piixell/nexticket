export type EntityAutocompleteOption = {
    id: string;
    label: string;
    title?: string;
    description?: string;
    searchText?: string;
};

export type EntityAutocompleteValue = {
    text: string;
    selectedId: string | null;
};

const normalize = (value: string) => value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('it-IT')
    .trim();

export function filterEntityOptions<T extends EntityAutocompleteOption>(query: string, options: T[]): T[] {
    const needle = normalize(query);
    if (!needle) return options;

    return options.filter(option => normalize([
        option.label,
        option.title,
        option.description,
        option.searchText,
    ].filter(Boolean).join(' ')).includes(needle));
}

export function resolveEntityOption<T extends EntityAutocompleteOption>(text: string, options: T[]): T | null {
    const normalizedText = normalize(text);
    const matches = options.filter(option => normalize(option.label) === normalizedText);
    return matches.length === 1 ? matches[0] : null;
}

export function updateEntityAutocompleteText(
    _value: EntityAutocompleteValue,
    text: string
): EntityAutocompleteValue {
    return { text, selectedId: null };
}
