import { EpubViewer } from "./epub-veiwer";

export type ReadAlongProps = {
  book: string;
};

export function ReadAlong({ book }: ReadAlongProps) {
  const bookTitle = book.split("-").join(" ");
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="shrink-0">
	<p className="text-lg">{bookTitle}</p>
      </div>
      <EpubViewer book={book} />
    </div>
  );
}
