import { useState } from "react";
import {
  ScriptProvider,
  useScriptContext,
} from "../audioengine/script-context";
import { useVoice } from "../audioengine/voice-context";
import { Teleprompter } from "./teleprompter";
import { Welcome } from "../welcome/welcome";
import { EpubViewer } from "./epub-veiwer";
import { Title, Heading } from "../components/typography";
import { Button } from "../components/button";
import { GenderTargets } from "../audioengine/voice-target";
import { Popup } from "../components/popup";

import { findBook, Books, type Book } from "../books";

function HideBookButton({
  bookVisible,
  onClick,
}: {
  bookVisible: boolean;
  onClick: () => void;
}) {
  return (
    <Button onClick={onClick}>{bookVisible ? "Hide Book" : "Show Book"}</Button>
  );
}

function Body({ book, showBook }: { book: Book; showBook: boolean }) {
  const { load } = useScriptContext();

  const { samplesRef, targetGender } = useVoice();
  const band = GenderTargets.find((t) => t.id === targetGender)!;
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* the same page as the training route; its graphs pick up the word lane from the provider */}
      <div className="flex min-h-0 flex-[3] flex-col">
        <Welcome />
      </div>
      {showBook ? (
        <>
          <Teleprompter samplesRef={samplesRef} band={band} />

          <div className="flex min-h-0 flex-[2] flex-col">
            <EpubViewer book={book} onChapter={load} />
          </div>
        </>
      ) : (
        <></>
      )}
    </div>
  );
}

export function ReadAlong({ bookId }: { bookId: string }) {
  const { recording } = useVoice();
  const [showBook, setShowBook] = useState(true);
  const [showHelp, setShowHelp] = useState(false);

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
        <div className="flex gap-4 pt-4 pl-4">
          <Heading>Reading {book.name}</Heading>
          <HideBookButton
            bookVisible={showBook}
            onClick={() => {
              setShowBook(!showBook);
            }}
          />
          <Button
            onClick={() => {
              setShowHelp(!showHelp);
            }}
          >
            Help
          </Button>
        </div>
        <Popup title="Help" open={showHelp}>
          <div>
            <Heading>How to use Readalong Telepompter</Heading>
            <p>
              The teleprompter whill highlight words in three colors depending
              on hitting the voice target
            </p>
            <ul>
              <li>
                <span className="text-amber-400">Amber</span> - Above the target
                band
              </li>
              <li>
                <span className="text-green-400">Green</span> - Within the
                target band
              </li>
              <li>
                <span className="text-sky-400">Blue</span> - Below the target
                band
              </li>
            </ul>
          </div>
        </Popup>
        <Body book={book} showBook={showBook} />
      </ScriptProvider>
    );
  }
}
