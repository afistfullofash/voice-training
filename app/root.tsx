import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import { useState } from "react";
import type { Route } from "./+types/root";
import { ButtonLink } from "./components/button";

import { type SidebarMenuEntrys, Sidebar } from "./components/sidebar";

import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

const SidebarEntrys: SidebarMenuEntrys = [
  {
    name: "Training",
    href: "/",
  },
  {
    name: "Voice Exercises",
    href: "/voice-exercises",
  },
  {
    name: "Read Along",
    children: [
      {
        name: "King James Bible",
        href: "/readalong/king-james-bible",
      },
      {
        name: "Quran",
        href: "/readalong/quran",
      },
      {
        name: "Alices Adventurs in Wonderland",
        href: "/readalong/alices-adventures-in-wonderland",
      },
      {
        name: "Pride and Prejeduce",
        href: "/readlong/pride-and-prejuduce",
      },
    ],
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [currentMenuItem, setCurrentMenuItem] = useState(SidebarEntrys[0].name);
  const currentYear = new Date().getFullYear();
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);

  const changeCurrentMenuItem = (itemName: string) => {
    setCurrentMenuItem(itemName);
  };

  const changeSidebarVisibility = () => {
    setIsSidebarVisible(!isSidebarVisible);
  };

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="Clacks-Overhead" content="Terry Pratchet" />
        <Meta />
        <Links />
      </head>
      <body className="flex h-dvh flex-col overflow-hidden">
        <nav className="shrink-0 bg-neutral-primary w-full border-b border-default">
          <div className="max-w-screen-xl flex flex-wrap items-center justify-between mx-auto p-4">
            <div
              className="HAMBURGER-ICON space-y-2"
              onClick={changeSidebarVisibility}
            >
              <span className="block h-0.5 w-8 bg-white"></span>
              <span className="block h-0.5 w-8 bg-white"></span>
              <span className="block h-0.5 w-8 bg-white"></span>
            </div>
            <h1 className="font-bold text-x1">Voice Trainer</h1>
            <ButtonLink href="https://en.wikipedia.org/wiki/Main_Page">
              Exit Page
            </ButtonLink>
          </div>
        </nav>
        <div className="flex flex-row overflow-hidden min-h-0 flex-1">
          <Sidebar
            entrys={SidebarEntrys}
            currentEntry={currentMenuItem}
            setCurrentMenuItem={changeCurrentMenuItem}
            visible={isSidebarVisible}
          />
          <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>
        </div>
        <footer className="shrink-0 px-4 py-2">
          <small>© Natalie Atkinson {currentYear}</small>
        </footer>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
