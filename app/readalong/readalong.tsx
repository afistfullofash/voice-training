import {
  ScriptProvider,
  useScriptContext,
} from "../audioengine/script-context";
import { useVoice } from "../audioengine/voice-context";
import { Teleprompter } from "./teleprompter";
import { Welcome } from "../welcome/welcome";
import { EpubViewer } from "./epub-veiwer";
import { Title, Heading } from "../components/typography";

import { findBook, Books, type Book } from "../books";

function Body({ book }: { book: Book }) {
  const { load } = useScriptContext();

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* the same page as the training route; its graphs pick up the word lane from the provider */}
      <div className="flex min-h-0 flex-[3] flex-col">
        <Welcome />
      </div>

      <Teleprompter />

      <div className="flex min-h-0 flex-[2] flex-col">
        <EpubViewer book={book} onChapter={load} />
      </div>
    </div>
  );
}

export function ReadAlong({ bookId }: { bookId: string }) {
  const { recording } = useVoice();

  const book = findBook(bookId);

  if (book === null) {
    return (
      <div>
        <Title>Could not find book: {bookId}</Title>
      </div>
    );
  } else {
    console.log({ message: "Reading book", book });
    return (
      <ScriptProvider recording={recording}>
        <Heading>Reading {book.name}</Heading>
        <Body book={book} />
      </ScriptProvider>
    );
  }
}
