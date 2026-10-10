import { GuaIndexClient } from "@/components/gua/gua-index-client";
import { buildGuaIndexModel } from "@/lib/gua-index-model";
import "@/styles/gua-index.css";
import "@/styles/gua-index-views.css";

export default function GuaIndexPage() {
  const model = buildGuaIndexModel();
  return <GuaIndexClient {...model} />;
}
