import type { Metadata } from "next";
import { AssetDetail } from "@/components/AssetDetail";
import { ASSETS, getAsset } from "@/lib/assets/catalog";

export function generateStaticParams() {
  return ASSETS.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const a = getAsset((await params).id);
  return { title: a ? `${a.name} (${a.symbol}) — Vetra Invest` : "Ativo — Vetra Invest" };
}

export default async function AssetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssetDetail id={id} />;
}
