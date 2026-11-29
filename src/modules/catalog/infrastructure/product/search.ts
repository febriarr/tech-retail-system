/** Pola ILIKE "mengandung teks", dengan karakter khusus (`%`, `_`, `\`) dinetralkan. */
export const containsPattern = (text: string): string =>
    `%${text.replace(/[\\%_]/g, '\\$&')}%`;
