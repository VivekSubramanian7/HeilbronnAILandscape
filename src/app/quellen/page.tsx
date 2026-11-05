import type { Metadata } from "next";
import SourcesView from "@/components/SourcesView";

export const metadata: Metadata = { title: "Quellen – Heilbronner Wissenskompass", robots: { index: false, follow: false } };

export default function Quellen() {
  return <SourcesView />;
}
