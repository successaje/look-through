import { Hero } from "@/components/landing/hero";
import { ThreeLenses } from "@/components/landing/three-lenses";
import { BoardPreview, ClosingCta, HowItWorks, RiskColumn } from "@/components/landing/sections";

export default function Home() {
  return (
    <>
      <Hero />
      <ThreeLenses />
      <BoardPreview />
      <RiskColumn />
      <HowItWorks />
      <ClosingCta />
    </>
  );
}
