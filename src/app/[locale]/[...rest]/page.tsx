import { notFound } from "next/navigation";

// Mọi đường dẫn không khớp trong một locale → not-found.tsx có bản dịch
export default function CatchAllPage() {
  notFound();
}
