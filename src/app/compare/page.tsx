import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareView } from "@/components/compare/compare-view";

export const metadata: Metadata = {
  title: "Compare",
  description: "Put two crypto treasury shares side by side: what you pay per dollar of backing, what ranks ahead of you, and what each would really sell for.",
};

export default function ComparePage() {
  // The chosen pair lives in the URL, which is only known at request time.
  return (
    <Suspense fallback={<div className="mx-auto min-h-[70vh] max-w-[1280px] px-4 pt-10 sm:px-6" />}>
      <CompareView />
    </Suspense>
  );
}
