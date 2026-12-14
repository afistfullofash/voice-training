import { useEffect, useState } from "react";
import { Button } from "./button";
type Props = {
  title: string;
  children: React.ReactNode;
  open: boolean;
};

export function Popup({ title, children, open }: Props) {
  const [openPopup, setOpenPopup] = useState(open);

  useEffect(() => {
    setOpenPopup(open);
  }, [open]);

  function closePopup() {
    setOpenPopup(false);
  }

  if (openPopup !== true) return null;
  return (
    <div
      id="overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    >
      <div
        id="dialog"
        className="bg-white text-neutral-900 w-full max-w-lg rounded-lg shadow-xl p-6
              focus:outline-none border-2 flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialogTitle"
      >
        <h2 id="dialogTitle" className="text-xl font-bold mb-4">
          {title}
        </h2>

        {children}
        <div>
          <Button onClick={closePopup}>Close</Button>
        </div>
      </div>
    </div>
  );
}
