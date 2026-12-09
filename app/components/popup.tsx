import { useEffect, useId, useRef, useState, Children } from "react";

type Props = {
  title: String;
  children: React.ReactNode;
  open: boolean;
};

export function Popup({ title, children, open }: Props) {
  const [openPopup, setOpenPopup] = useState(open);

  const handlelosePopUp = (e: any) => {
    if (e.target.id === "ModelContainer") {
      setOpenPopup(false);
    }
  };

  if (openPopup !== true) return null;
  return (
    <div
      id="ModelContainer"
      onClick={handlelosePopUp}
      className="fixed inset-0 bg-black flex justify-center items-center bg-opacity-20 backdrop-blur-sm"
    >
      <div className="p-2 bg-white w-10/12 md:w-1/2 lg:1/3 shadow-inner border-e-emerald-600 rounded-lg py-5">
        <div className="w-full p-3 justify-center items-center">
          <h2 className="font-semibold py-3 text-center text-xl">{title}</h2>
        </div>
        {children}
      </div>
    </div>
  );
}
