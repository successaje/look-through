import type { Metadata } from "next";
import { ExitView } from "@/components/exit/exit-view";

export const metadata: Metadata = {
  title: "Exit check",
  description: "Connect a wallet or pick a token to see what your tokenized treasury shares could actually be sold for right now.",
};

export default function ExitPage() {
  return <ExitView />;
}
