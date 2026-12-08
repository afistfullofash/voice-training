// type ButtonProps = {
  
// }

// export function Button({ children}) {
  
// }

type ButtonLinkProps = {
  children: React.ReactNode;
  href: String,
  alt: String
}

export function ButtonLink({children, href, alt }: ButtonLinkProps) {
  return (
    <a
      className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      href={href}
      alt={alt}
    >
      {children}
    </a>
  )
}
