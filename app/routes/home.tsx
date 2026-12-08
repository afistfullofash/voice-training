import type { Route } from "./+types/home";
import { Welcome } from "../welcome/welcome";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Voice Trainer" },
    { name: "description", content: "Transgender Voice Trainer" },
  ];
}

export default function Home() {
  return <Welcome />;
}
