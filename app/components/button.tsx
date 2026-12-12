type ButtonProps = {
  onClick: () => void;
  children: React.ReactNode;
};

const buttonCss =
  "bg-rose-400 hover:bg-rose-700 text-white font-bold py-2 px-4 rounded";

export function Button({ onClick, children }: ButtonProps) {
  return (
    <button className={buttonCss} onClick={onClick}>
      {children}
    </button>
  );
}

type ButtonLinkProps = {
  children: React.ReactNode;
  href: string;
};

export function ButtonLink({ children, href }: ButtonLinkProps) {
  return (
    <a className={buttonCss} href={href}>
      {children}
    </a>
  );
}
