import type { Metadata } from "next";
import { BoardView } from "@/components/board/board-view";

export const metadata: Metadata = {
  title: "Board",
  description: "Every crypto treasury company whose shares trade as tokens on Solana, with the look-through price of each.",
};

export default function BoardPage() {
  return <BoardView />;
}
