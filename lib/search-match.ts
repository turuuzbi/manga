/**
 * Series search that understands Mongolian typed in Latin letters.
 *
 * Many readers type without a Cyrillic keyboard ("tsars modon", "hvn bolovch"),
 * and there is no single Latin spelling for Ө, Ү, Х or Ц. So
 * both the title and the query are reduced to the same rough sound key, where
 * the letters people swap (ө/о/ү/у, х/h/kh, ц/ts/c …) become one letter, and
 * the keys are compared. A small typo is forgiven on longer words.
 */

const CYRILLIC_TO_KEY: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "iu", ж: "j", з: "z",
  и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "u", ө: "u", п: "p",
  р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "h", ц: "c", ч: "q",
  ш: "w", щ: "w", ъ: "", ы: "i", ь: "", э: "e", ю: "iu", я: "ia",
};

/** The rough sound of a text: Latin letters, digits and single spaces. */
export function soundKey(text: string): string {
  let value = text.toLowerCase().normalize("NFC");

  // Latin spellings first, so "sh" is not read as "s" + "h".
  value = value
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/w/g, "v")
    .replace(/sh/g, "ш")
    .replace(/ch/g, "ч")
    .replace(/zh|dj/g, "j")
    .replace(/kh|x/g, "h")
    .replace(/ye/g, "e")
    .replace(/y/g, "i")
    .replace(/o/g, "u")
    // "v" between consonants (or before i) is how many people type ү: "hvn", "zvi".
    .replace(/(^|[^a-zа-яёөү]|[bcdfghjklmnpqrstzшч])v(?=[bcdfghijklmnpqrstzшч])/g, "$1u");

  let key = "";
  for (const letter of value) {
    if (letter in CYRILLIC_TO_KEY) key += CYRILLIC_TO_KEY[letter];
    else if (/[a-z0-9]/.test(letter)) key += letter;
    else key += " ";
  }

  return key
    .replace(/t[sc]|tz/g, "c")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/ +/g, " ")
    .trim();
}

/** Edit distance, giving up once it passes `limit`. */
function withinDistance(left: string, right: string, limit: number): boolean {
  if (Math.abs(left.length - right.length) > limit) return false;

  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let best = row;
    for (let column = 1; column <= right.length; column += 1) {
      const value = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
      );
      current.push(value);
      if (value < best) best = value;
    }
    if (best > limit) return false;
    previous = current;
  }

  return previous[right.length] <= limit;
}

/** How well one query word fits a text: 3 word start, 2 inside, 1 near miss. */
function wordScore(word: string, textWords: string[], text: string): number {
  if (textWords.some((entry) => entry.startsWith(word))) return 3;
  if (word.length >= 3 && text.includes(word)) return 2;
  if (word.length < 4) return 0;

  const limit = word.length >= 8 ? 2 : 1;
  return textWords.some(
    (entry) =>
      withinDistance(word, entry, limit) ||
      withinDistance(word, entry.slice(0, word.length), limit),
  )
    ? 1
    : 0;
}

function textScore(words: string[], text: string): number {
  if (!text) return 0;
  const textWords = text.split(" ");
  let total = 0;
  for (const word of words) {
    const score = wordScore(word, textWords, text);
    // Every word has to fit somewhere.
    if (score === 0) return 0;
    total += score;
  }
  return total / words.length;
}

type SearchableSeries = {
  mangaName: string;
  author?: string | null;
  artist?: string | null;
  viewCount: number;
  genres: { genre: { name: string } }[];
};

/** Series matching the query, best match first. An empty query matches none. */
export function searchSeries<T extends SearchableSeries>(
  series: T[],
  query: string,
): T[] {
  const raw = query.trim().toLowerCase();
  const queryKey = soundKey(query);
  if (!raw || !queryKey) return [];

  const words = queryKey.split(" ");

  return series
    .map((entry) => {
      const title = soundKey(entry.mangaName);
      let score = 0;
      if (entry.mangaName.toLowerCase().includes(raw)) score = 60;
      else if (title.startsWith(queryKey)) score = 55;
      else if (queryKey.length >= 3 && title.includes(queryKey)) score = 50;
      else {
        const byWords = textScore(words, title);
        if (byWords > 0) score = 20 + byWords * 8;
      }

      if (score === 0) {
        const people = Math.max(
          textScore(words, soundKey(entry.author ?? "")),
          textScore(words, soundKey(entry.artist ?? "")),
        );
        if (people > 1) score = 10 + people;
      }
      if (score === 0) {
        const hasGenre = entry.genres.some(({ genre }) =>
          soundKey(genre.name).startsWith(queryKey),
        );
        if (hasGenre && queryKey.length >= 2) score = 5;
      }

      return { entry, score };
    })
    .filter((row) => row.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score || right.entry.viewCount - left.entry.viewCount,
    )
    .map((row) => row.entry);
}
