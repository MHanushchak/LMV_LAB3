"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageOff } from "lucide-react";
import { useLocale } from "@/src/i18n/locale";
import { productPhoto } from "@/src/features/catalog/product-images";

export function ProductImage({ name, productId, compact = false }: { name: string; productId?: string; compact?: boolean }) {
  const { t } = useLocale();
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const photo = productPhoto(productId);
  const size = compact ? 64 : 96;
  const imageFrame = `flex shrink-0 items-center justify-center rounded-xl border border-neutral-300 p-1 ${compact ? "h-16 w-16" : "h-24 w-24"}`;
  if (photo && photo.src !== failedSource) return <span className={`${imageFrame} bg-white`}>
    <Image src={photo.src} alt={name} width={size} height={size} sizes={`${size}px`} className="h-full w-full object-contain object-center" onError={() => setFailedSource(photo.src)} />
  </span>;
  return <span role="img" aria-label={t("{name}: image placeholder", { name })} className={`${imageFrame} bg-neutral-50 text-neutral-500`}><ImageOff className="h-8 w-8" strokeWidth={2} aria-hidden="true" /></span>;
}
