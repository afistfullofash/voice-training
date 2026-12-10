import { useEffect, useState } from "react";
import { initEpubFile, type EpubFile } from "@lingo-reader/epub-parser";

export function useEpub(file: File | null) {
  const [epub, setEpub] = useState<EpubFile | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!file) {
      setEpub(null);
      return;
    }
    let cancelled = false;
    let opened: EpubFile | null = null;

    console.log({ message: "epub: pre init" });
    initEpubFile(file, "/epub-resources")
      .then((e) => {
        if (cancelled) {
          e.destroy();
          return;
        }
        opened = e;
        console.log({ message: "epub: pre set" });
        setEpub(e);
        console.log({ message: "epub: past set" });
        setError(null);
        console.log({ message: "epub: past set error" });
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err : new Error(String(err)));
      });

    return () => {
      cancelled = true;
      opened?.destroy(); // frees what the parser holds for this book
    };
  }, [file]);

  return { epub, error };
}
