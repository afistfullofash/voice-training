import type { Route } from "./+types/readalong";
import { useParams } from "react-router";
import { ReadAlong } from "../readalong/readalong";

export default function BookPage() {
  const bookParam = useParams().bookId;
  console.log({ message: "readalong reoute", bookParam });
  const book = bookParam ? bookParam : "/";
  return <ReadAlong bookId={book} />;
}
