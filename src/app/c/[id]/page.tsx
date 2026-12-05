import type { Metadata } from "next";
import { notFound } from "next/navigation";
import universe from "@/data/universe.json";
import { CompanyView } from "@/components/company/company-view";

const COMPANIES = (universe as { companies: { entityId: string; ticker: string; name: string; reserves: string[] }[] }).companies;
const find = (id: string) => COMPANIES.find((c) => c.ticker.toLowerCase() === id.toLowerCase() || c.entityId === id.toLowerCase());

export function generateStaticParams() {
  return COMPANIES.map((c) => ({ id: c.ticker.toLowerCase() }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = find(id);
  if (!c) return { title: "Not found" };
  return {
    title: `${c.name} (${c.ticker})`,
    description: `What a share of ${c.name} is backed by, what ranks ahead of shareholders, and what its tokenized share on Solana can actually be sold for.`,
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = find(id);
  if (!c) notFound();
  return <CompanyView id={c.ticker.toLowerCase()} fallbackName={c.name} ticker={c.ticker} />;
}
