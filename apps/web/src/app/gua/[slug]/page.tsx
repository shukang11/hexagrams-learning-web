import { listHexagramDetails } from "@hlw/data/detail";
import { notFound } from "next/navigation";
import { GuaDetailView } from "@/components/gua/gua-detail-view";
import "@/styles/gua-detail.css";

export function generateStaticParams() {
  return listHexagramDetails().map((h) => ({ slug: h.slug }));
}

export default async function GuaSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = listHexagramDetails();
  const hexagram = all.find((h) => h.slug === slug);
  if (!hexagram) notFound();
  const prevGua = all.find((h) => h.id === (hexagram.id > 1 ? hexagram.id - 1 : 64));
  const nextGua = all.find((h) => h.id === (hexagram.id < 64 ? hexagram.id + 1 : 1));
  return <GuaDetailView hexagram={hexagram} prevGua={prevGua} nextGua={nextGua} />;
}
