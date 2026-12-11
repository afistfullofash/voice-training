export type Book = {
  name: string;
  epub: string;
  id: string;
};

export const Books: Book[] = [
  {
    name: "King James Bible",
    epub: "king-james-bible.epub",
    id: "king-james-bible",
  },
  {
    name: "Quran",
    epub: "quran.epub",
    id: "quran",
  },
  {
    name: "Alice's Adventures in Wonderland",
    epub: "alices-adventures-in-wonderland.epub",
    id: "alices-adventures-in-wonderland",
  },
  {
    name: "Pride and Prejudice",
    epub: "pride-and-prejudice.epub",
    id: "pride-and-prejudice",
  },
];

export function findBook(bookId: string): Book | null {
  return Books.find((book) => book.id === bookId) ?? null;
}
