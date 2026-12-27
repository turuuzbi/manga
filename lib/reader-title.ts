/** What a reader is called by how many chapters they have opened. */
const TITLES = [
  { from: 1000, name: "Домогт уншигч" },
  { from: 500, name: "Шөнийн уншигч" },
  { from: 200, name: "Номын хорхойтон" },
  { from: 50, name: "Тогтмол уншигч" },
  { from: 10, name: "Сонирхогч" },
  { from: 0, name: "Шинэ уншигч" },
];

export function readerTitle(chaptersRead: number): string {
  return (TITLES.find((title) => chaptersRead >= title.from) ?? TITLES[TITLES.length - 1]).name;
}
