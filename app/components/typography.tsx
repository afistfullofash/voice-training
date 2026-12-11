export function Heading({ children }: { children: React.ReactNode }) {
  return <h1 className="text-xl underline">{children}</h1>;
}

export function Title({ children }: { children: React.ReactNode }) {
  return <h1 className="text-2xl">{children}</h1>;
}
