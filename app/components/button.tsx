type ButtonProps = {
  onClick: () => void;
  children: React.ReactNode;
};

export function Button({ onClick, children }: ButtonProps) {
  return (
    <button
      className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      onClick={onClick}
    >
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
    <a
      className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      href={href}
    >
      {children}
    </a>
  );
}
