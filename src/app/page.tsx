import { Hero } from "@/components/landing/hero";
import { ThreeLenses } from "@/components/landing/three-lenses";
import { Tour } from "@/components/landing/tour";
import { ClosingCta, HowItWorks, RiskColumn } from "@/components/landing/sections";

export default function Home() {
  return (
    <>
      <Hero />
      <ThreeLenses />
      <Tour />
      <RiskColumn />
      <HowItWorks />
      <ClosingCta />
    </>
  );
}
