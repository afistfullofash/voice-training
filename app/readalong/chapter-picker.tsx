import { useMemo, useState } from "react";
import DOMPurify from "dompurify";
import { flatten, useEpub, type TocItem } from "./use-epub";

export function ChapterPicker({
  onChapter,
}: {
  onChapter: (html: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const { epub, error } = useEpub(file);
  const entries = useMemo(
    () => (epub ? flatten(epub.getToc() as TocItem[]) : []),
    [epub],
  );

  const open = async (href: string) => {
    if (!epub) return;
    const target = epub.resolveHref(href);
    if (!target) return;
    const chapter = await epub.loadChapter(target.id);
    if (chapter?.html) onChapter(DOMPurify.sanitize(chapter.html));
  };

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3">
      <input
        type="file"
        accept=".epub,application/epub+zip"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      {entries.length > 0 && (
        <select defaultValue="" onChange={(e) => open(e.target.value)}>
          <option value="" disabled>
            Choose a chapter…
          </option>
          {entries.map((en, i) => (
            <option key={i} value={en.href}>
              {"\u00A0".repeat(en.depth * 2)}
              {en.label}
            </option>
          ))}
        </select>
      )}
      {error && <span>Couldn't read that book: {error.message}</span>}
    </div>
  );
}
