"use client";

import React, { useState } from "react";
import { Utensils } from "lucide-react";

interface FoodImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  iconClassName?: string;
  loading?: "lazy" | "eager";
}

export function FoodImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  containerClassName = "",
  iconClassName = "w-8 h-8 text-stone-300",
  loading = "lazy",
}: FoodImageProps) {
  const [hasError, setHasError] = useState(false);
  const cleanSrc = typeof src === "string" ? src.trim() : "";

  if (!cleanSrc || hasError) {
    return (
      <div
        className={`w-full h-full bg-linear-to-br from-amber-50/70 via-stone-100 to-stone-200/80 flex flex-col items-center justify-center text-stone-400 select-none ${containerClassName}`}
        title={alt}
      >
        <Utensils className={`${iconClassName} stroke-[1.5]`} />
      </div>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      loading={loading}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

