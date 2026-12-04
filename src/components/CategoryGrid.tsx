"use client";

import React, { useMemo, useState, useEffect } from "react";
import { Category, MenuItem } from "@/types";
import { useLanguage } from "@/context/LanguageContext";
import { FoodImage } from "@/components/ui/FoodImage";
import {
  Flame,
  Utensils,
  Salad,
  Crown,
  GlassWater,
  IceCream,
  ChevronLeft,
  LayoutGrid,
  Rows2,
} from "lucide-react";

type CategoryLayoutMode = "grid" | "vertical";
const LAYOUT_STORAGE_KEY = "raheeb_category_layout_mode";

interface CategoryGridProps {
  categories: Category[];
  menuItems: MenuItem[];
  onSelectCategory: (categoryId: string) => void;
  brandColor?: string;
}

const iconMap: Record<string, React.ReactNode> = {
  Flame: <Flame className="w-8 h-8" />,
  Utensils: <Utensils className="w-8 h-8" />,
  Salad: <Salad className="w-8 h-8" />,
  Crown: <Crown className="w-8 h-8" />,
  GlassWater: <GlassWater className="w-8 h-8" />,
  IceCream: <IceCream className="w-8 h-8" />,
};

export function CategoryGrid({
  categories,
  menuItems,
  onSelectCategory,
  brandColor = "#780000",
}: CategoryGridProps) {
  const { isRtl } = useLanguage();
  const [layoutMode, setLayoutMode] = useState<CategoryLayoutMode>("grid");

  // Restore saved customer layout preference safely on client
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (saved === "grid" || saved === "vertical") {
        setLayoutMode(saved);
      }
    } catch {}
  }, []);

  const handleToggleLayout = (mode: CategoryLayoutMode) => {
    setLayoutMode(mode);
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, mode);
    } catch {}
  };

  const activeCategories = useMemo(
    () =>
      categories
        .filter((cat) => cat.isActive)
        .sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999)),
    [categories]
  );

  // Precompute dish counts and fallback dish cover image per category
  const categoryStats = useMemo(() => {
    const map = new Map<string, { count: number; fallbackImage: string }>();
    for (const item of menuItems) {
      const current = map.get(item.categoryId) || { count: 0, fallbackImage: "" };
      current.count += 1;
      if (!current.fallbackImage && item.imageUrl && item.imageUrl.trim()) {
        current.fallbackImage = item.imageUrl.trim();
      }
      map.set(item.categoryId, current);
    }
    return map;
  }, [menuItems]);

  if (activeCategories.length === 0) {
    return (
      <div className="py-16 text-center text-stone-400 font-bold text-sm">
        {isRtl ? "لا توجد أقسام متاحة حالياً" : "No categories available"}
      </div>
    );
  }

  return (
    <section className="space-y-3">
      {/* Section Heading + Layout Switcher */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="text-base sm:text-lg font-black text-stone-900 flex items-center gap-2">
          <span
            className="w-1.5 h-5 rounded-full inline-block"
            style={{ backgroundColor: brandColor }}
          />
          <span>{isRtl ? "أقسام المنيو" : "Menu Categories"}</span>
        </h2>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-stone-400">
            {isRtl ? `${activeCategories.length} أقسام` : `${activeCategories.length} categories`}
          </span>

          {/* Grid / Vertical View Toggle */}
          <div
            className="inline-flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200/80"
            role="group"
            aria-label={isRtl ? "تغيير طريقة عرض الأقسام" : "Switch category layout"}
          >
            <button
              type="button"
              onClick={() => handleToggleLayout("grid")}
              title={isRtl ? "عرض شبكي" : "Grid view"}
              aria-label={isRtl ? "عرض شبكي" : "Grid view"}
              aria-pressed={layoutMode === "grid"}
              style={layoutMode === "grid" ? { backgroundColor: brandColor } : undefined}
              className={`w-7 h-7 rounded-[10px] flex items-center justify-center transition-all ${
                layoutMode === "grid"
                  ? "text-white shadow-xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleToggleLayout("vertical")}
              title={isRtl ? "عرض عمودي" : "Vertical view"}
              aria-label={isRtl ? "عرض عمودي" : "Vertical view"}
              aria-pressed={layoutMode === "vertical"}
              style={layoutMode === "vertical" ? { backgroundColor: brandColor } : undefined}
              className={`w-7 h-7 rounded-[10px] flex items-center justify-center transition-all ${
                layoutMode === "vertical"
                  ? "text-white shadow-xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <Rows2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Category Cards Container (Grid or Vertical Banner Mode) */}
      <div
        className={
          layoutMode === "grid"
            ? "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"
            : "grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4"
        }
      >
        {activeCategories.map((category) => {
          const stats = categoryStats.get(category.id) || { count: 0, fallbackImage: "" };
          const coverImage =
            category.imageUrl && category.imageUrl.trim()
              ? category.imageUrl.trim()
              : stats.fallbackImage;
          const title = (isRtl ? category.nameAr : category.nameEn || category.nameAr).trim();
          const hasSubcategories =
            Array.isArray(category.subcategories) && category.subcategories.length > 0;

          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className={`group relative w-full rounded-2xl sm:rounded-3xl overflow-hidden text-right shadow-sm hover:shadow-xl border border-stone-200/80 transition-all duration-300 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#780000] bg-stone-900 ${
                layoutMode === "grid"
                  ? "aspect-[4/3.5] sm:aspect-[4/3.2]"
                  : "h-32 sm:h-40"
              }`}
            >
              {/* Background Image or Brand Gradient Fallback */}
              {coverImage ? (
                <FoodImage
                  src={coverImage}
                  alt={title}
                  loading="eager"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                  containerClassName="absolute inset-0 bg-gradient-to-br from-stone-800 via-stone-900 to-black"
                  iconClassName="w-10 h-10 text-white/25"
                />
              ) : (
                <div
                  className="absolute inset-0 flex items-center justify-center transition-transform duration-500 group-hover:scale-105"
                  style={{
                    background: `linear-gradient(135deg, ${brandColor} 0%, #1c1917 100%)`,
                  }}
                >
                  <div className="text-white/20">
                    {iconMap[category.iconName] || <Utensils className="w-10 h-10" />}
                  </div>
                </div>
              )}

              {/* Dark Vignette Overlay for High-Contrast Typography */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15 group-hover:from-black/80 transition-colors duration-300" />

              {/* Top Row: Dish Count Pill */}
              <div className="absolute top-2.5 inset-x-2.5 sm:top-3 sm:inset-x-3 flex items-center justify-between">
                {stats.count > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold text-white/95 bg-black/40 backdrop-blur-md border border-white/15 shadow-xs">
                    {isRtl ? `${stats.count} صنف` : `${stats.count} items`}
                  </span>
                ) : (
                  <span />
                )}

                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-transform duration-300 group-hover:-translate-x-0.5">
                  <ChevronLeft className="w-4 h-4 stroke-[2.5] ltr:rotate-180" />
                </span>
              </div>

              {/* Bottom Row: Category Name & Subcategories Hint */}
              <div
                className={`absolute flex flex-col items-start gap-0.5 ${
                  layoutMode === "grid"
                    ? "inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-3.5"
                    : "inset-x-4 bottom-3.5 sm:inset-x-5 sm:bottom-4"
                }`}
              >
                <h3
                  className={`text-white font-black leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)] line-clamp-2 text-start ${
                    layoutMode === "grid" ? "text-base sm:text-lg" : "text-lg sm:text-2xl"
                  }`}
                >
                  {title}
                </h3>
                {hasSubcategories && (
                  <p className="text-[10px] sm:text-xs font-semibold text-amber-200/95 truncate max-w-full drop-shadow-xs">
                    {category.subcategories!.slice(0, layoutMode === "vertical" ? 5 : 3).join(" • ")}
                    {category.subcategories!.length > (layoutMode === "vertical" ? 5 : 3) ? " ..." : ""}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

