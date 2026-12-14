import { useMemo, useState, useEffect } from "react";
import DOMPurify from "dompurify";
import { Heading } from "../components/typography";
import { useEpub, flatten, type TocItem } from "./use-epub";

import type { Book } from "../books";

type Props = {
  book: Book;
  onChapter?: (html: string) => void; // gets the sanitized HTML of each chapter you open
};

export function EpubViewer({ book, onChapter }: Props) {
  const [loading, setLoading] = useState(true);
  const [chapterName, setChapterName] = useState("");
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFile(null);
    setHtml("");
    setChapterName("");
    setLoading(true);

    const epubFileName = `${import.meta.env.BASE_URL}books/${book.epub}`;
    // console.log({ message: "epubFileName", epubFileName, bookProp: book });

    fetch(epubFileName)
      .then((response) => {
        if (!response.ok)
          throw new Error(`Couldn't load ${epubFileName} (${response.status})`);
        return response.blob();
      })
      .then((blob) => {
        if (!cancelled) setFile(new File([blob], book.epub));
        setLoading(false);
      })
      .catch((error) => console.error(error));

    return () => {
      cancelled = true;
    };
  }, [book.epub]);

  const { epub, error } = useEpub(file);
  const [html, setHtml] = useState("");
  const [view, setView] = useState<"rendered" | "source">("rendered");

  const entries = useMemo(
    () => (epub ? flatten(epub.getToc() as TocItem[]) : []),
    [epub],
  );

  const open = async (href: string) => {
    if (!epub) return;
    const target = epub.resolveHref(href); // TOC href -> { id: spine id, selector: #fragment }
    if (!target) return;
    const chapter = await epub.loadChapter(target.id);
    setHtml(chapter?.html ?? "");
    if (chapter?.html) onChapter?.(DOMPurify.sanitize(chapter.html));
  };

  // Chapter HTML is untrusted input, so sanitize before rendering it
  const safeHtml = useMemo(() => DOMPurify.sanitize(html), [html]);
  if (loading) {
    return (
      <div className="flex items-center justify-center justify-items-center">
        <div className="bg-rose-400 px-4 py-2 rounded-md flex">
          <svg className="mr-3 size-5 animate-spin" viewBox="0 0 24 24"></svg>
          Loading Book…
        </div>
      </div>
    );
  } else if (error as Error) {
    if (error) {
      return (
        <div className="flex items-center justify-center justify-items-center">
          <div className="bg-rose-400 px-4 py-2 rounded-md flex">
            <span>Couldn't read that book: {error.message}</span>
          </div>
        </div>
      );
    }
  } else {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex min-h-0 flex-1 gap-4">
          <nav className="w-100 shrink-0 overflow-y-auto">
            <Heading>Chapters</Heading>
            {entries.map((e, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setChapterName(e.label);
                  open(e.href);
                }}
                className="block w-full text-left hover:underline"
                style={{ paddingLeft: e.depth * 12 }}
              >
                {e.label}
              </button>
            ))}
          </nav>

          <main className="min-w-0 flex-1 overflow-y-auto">
            <Heading>{chapterName}</Heading>
            {view === "source" ? (
              <pre className="whitespace-pre-wrap text-sm">{html}</pre>
            ) : (
              <article
                className="mr-5"
                dangerouslySetInnerHTML={{ __html: safeHtml }}
              />
            )}
          </main>
        </div>
      </div>
    );
  }
}
