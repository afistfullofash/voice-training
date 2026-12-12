import { useEffect, useState } from "react";

type Props = {
  title: String;
  children: React.ReactNode;
  open: boolean;
};

export function Popup({ title, children, open }: Props) {
  const [openPopup, setOpenPopup] = useState(open);

  useEffect(() => {
    setOpenPopup(open)
  }, [open]);
  
  function closePopup() {
    setOpenPopup(false)
  }
  
  if (openPopup !== true) return null;
  return (
    <div id="overlay"
      class={popupCss}>

  <!-- Dialog -->
  <div id="dialog"
       className="bg-white w-full max-w-lg rounded-lg shadow-xl p-6
              focus:outline-none"
       role="dialog"
       aria-modal="true"
       aria-labelledby="dialogTitle">
       
      <h2 id="dialogTitle" className="text-xl font-bold mb-4">
        {title}
      </h2>

    {children}
    <Button onClick={closeModal}>Close</Button>
  </div>
</div>
  );
}
