import { ChapterPicker } from "./chapter-picker";
import { useScriptContext } from "../audioengine/script-context";
import { Teleprompter } from "./teleprompter";

export function ReadingPanel() {
  const { load, wpm, setWpm, words } = useScriptContext();

  return (
    <div className="flex shrink-0 flex-col gap-3">
      <ChapterPicker onChapter={load} />
      {words.length > 0 && (
        <>
          <label>
            Pace (words per minute){" "}
            <input
              type="number"
              min={60}
              max={300}
              value={wpm}
              onChange={(e) => setWpm(Number(e.target.value) || 150)}
              className="w-20 rounded border border-white/20 bg-transparent px-1"
            />
          </label>
          <Teleprompter />
        </>
      )}
    </div>
  );
}
