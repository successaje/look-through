import { Hero } from "@/components/landing/hero";
import { Tape } from "@/components/landing/tape";
import { ThreeLenses } from "@/components/landing/three-lenses";
import { Tour } from "@/components/landing/tour";
import { BoardPreview, ClosingCta, HowItWorks, RiskColumn } from "@/components/landing/sections";

export default function Home() {
  return (
    <>
      <Hero />
      <Tape />
      <ThreeLenses />
      <Tour />
      <BoardPreview />
      <RiskColumn />
      <HowItWorks />
      <ClosingCta />
    </>
  );
}
