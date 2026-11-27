"use client";

import React, { useState, useEffect } from "react";
import { Utensils } from "lucide-react";

/**
 * Extracts and cleans actual direct image URLs from Google Search redirect links,
 * unescapes encoded URLs, and upgrades insecure http to https.
 */
export function cleanImageUrl(inputUrl?: string | null): string {
  if (!inputUrl || typeof inputUrl !== "string") return "";
  let url = inputUrl.trim();

  // If user pasted a Google Search imgres or url redirect:
  if (url.includes("google.com/imgres") || url.includes("google.com/url")) {
    try {
      const parsed = new URL(url);
      const imgurl = parsed.searchParams.get("imgurl") || parsed.searchParams.get("url");
      if (imgurl) {
        url = decodeURIComponent(imgurl);
      }
    } catch {
      const match = url.match(/[?&](?:imgurl|url)=([^&]+)/);
      if (match) {
        url = decodeURIComponent(match[1]);
      }
    }
  }

  // Upgrade insecure http to https where applicable (prevents mixed content block)
  if (url.startsWith("http://") && !url.includes("localhost") && !url.includes("127.0.0.1")) {
    url = url.replace("http://", "https://");
  }

  return url;
}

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
  const resolvedSrc = cleanImageUrl(src);

  // Automatically reset error state whenever src changes!
  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || hasError) {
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
      key={resolvedSrc}
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => {
        setHasError(true);
      }}
      className={className}
    />
  );
}
