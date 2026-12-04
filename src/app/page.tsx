"use client";

import React, { useEffect, useState, useMemo, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Category, MenuItem, RestaurantSettings } from "@/types";
import { LanguageProvider, useLanguage } from "@/context/LanguageContext";
import { CartProvider, useCart } from "@/context/CartContext";
import { CustomerProvider } from "@/context/CustomerContext";
import { Header } from "@/components/Header";
import { Banner } from "@/components/Banner";
import { CategoryGrid } from "@/components/CategoryGrid";
import { MenuItemCard } from "@/components/MenuItemCard";
import { ItemCustomizerModal } from "@/components/ItemCustomizerModal";
import { CartDrawer } from "@/components/CartDrawer";
import { CustomerProfileDrawer } from "@/components/CustomerProfileDrawer";
import { Footer } from "@/components/Footer";
import { subscribeToLiveEvents } from "@/lib/realtime";
import { LottiePreloader } from "@/components/LottiePreloader";
import { PromoDishBanner } from "@/components/PromoDishBanner";
import { ThemeSync } from "@/components/ThemeSync";

import {
  Search,
  ShoppingBag,
  ChevronLeft,
  ArrowRight,
  X,
} from "lucide-react";

function MenuContent() {
  const searchParams = useSearchParams();
  const { isRtl, t } = useLanguage();
  const { setTableNumber, setOrderType, totalItemsCount, subtotal, setIsCartOpen } = useCart();

  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  // null = Home view (Category cards only); string = Opened category detail view
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sync browser back/forward button with selectedCategoryId so mobile Back returns to categories
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const catFromState = event.state?.categoryId ?? null;
      setSelectedCategoryId(catFromState);
      setSelectedSubcategory("all");
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleOpenCategory = useCallback((catId: string) => {
    setSelectedCategoryId(catId);
    setSelectedSubcategory("all");
    try {
      window.history.pushState({ categoryId: catId }, "", window.location.href);
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleBackToCategories = useCallback(() => {
    if (window.history.state?.categoryId) {
      window.history.back();
    } else {
      setSelectedCategoryId(null);
      setSelectedSubcategory("all");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Automatically detect table from URL QR query (?table=X) or mode (?mode=delivery|takeaway)
  useEffect(() => {
    const tbl = searchParams.get("table");
    if (tbl) {
      const num = parseInt(tbl, 10);
      if (!isNaN(num) && num > 0) {
        setTableNumber(num);
        setOrderType("table");
        return;
      }
    }
    setTableNumber(null);
    const mode = searchParams.get("mode");
    if (mode === "takeaway") {
      setOrderType("takeaway");
    } else {
      setOrderType("delivery");
    }
  }, [searchParams, setTableNumber, setOrderType]);

  // Load menu data and settings
  const fetchData = async () => {
    try {
      const [settingsRes, catRes, menuRes] = await Promise.all([
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
        fetch("/api/menu", { cache: "no-store" }),
      ]);
      const [settingsData, catData, menuData] = await Promise.all([
        settingsRes.json(),
        catRes.json(),
        menuRes.json(),
      ]);
      setSettings(settingsData);
      setCategories(catData);
      setMenuItems(menuData);
    } catch (err) {
      console.error("Failed to load menu data", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Supabase Realtime WebSocket subscription (<100ms instant updates)
    const unsubscribe = subscribeToLiveEvents((event, payload) => {
      if (event === "menu_updated") {
        if (payload && payload.deleted && payload.id) {
          setMenuItems((prev) => prev.filter((i) => i.id !== payload.id));
        } else if (Array.isArray(payload)) {
          setMenuItems(payload);
        } else if (payload && payload.id) {
          setMenuItems((prev) => {
            const exists = prev.some((i) => i.id === payload.id);
            return exists
              ? prev.map((i) => (i.id === payload.id ? { ...i, ...payload } : i))
              : [...prev, payload];
          });
        } else {
          fetchData();
        }
      } else if (event === "categories_updated") {
        if (Array.isArray(payload)) {
          setCategories(payload);
        } else {
          fetchData();
        }
      } else if (event === "settings_updated") {
        fetchData();
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const brandColor = settings?.primaryColor || "#780000";
  const isSearching = searchQuery.trim().length > 0;

  const activeCategory = useMemo(
    () => (selectedCategoryId ? categories.find((c) => c.id === selectedCategoryId) || null : null),
    [categories, selectedCategoryId]
  );

  // Global search results across the ENTIRE menu
  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    const query = searchQuery.toLowerCase().trim();
    return menuItems
      .filter((item) => {
        const matchesName =
          item.nameAr.toLowerCase().includes(query) ||
          item.nameEn.toLowerCase().includes(query);
        const matchesDesc =
          item.descriptionAr.toLowerCase().includes(query) ||
          item.descriptionEn.toLowerCase().includes(query);
        const matchesSub = (item.subcategory || "").toLowerCase().includes(query);
        return matchesName || matchesDesc || matchesSub;
      })
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  }, [menuItems, searchQuery, isSearching]);

  // All dishes belonging to the currently opened category
  const categoryItems = useMemo(() => {
    if (!selectedCategoryId) return [];
    return menuItems
      .filter((item) => item.categoryId === selectedCategoryId)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  }, [menuItems, selectedCategoryId]);

  // Dishes filtered by selected subcategory within the opened category
  const displayedCategoryItems = useMemo(() => {
    if (selectedSubcategory === "all") return categoryItems;
    return categoryItems.filter((item) => item.subcategory === selectedSubcategory);
  }, [categoryItems, selectedSubcategory]);

  // Subcategories for the opened category (from category config, plus any subcategory present on its dishes)
  const activeSubcategories = useMemo(() => {
    if (!activeCategory) return [];
    const configured = Array.isArray(activeCategory.subcategories)
      ? activeCategory.subcategories.filter((s) => s && s.trim())
      : [];
    const fromItems = categoryItems
      .map((i) => i.subcategory?.trim())
      .filter((s): s is string => Boolean(s));
    const merged = [...configured];
    for (const sub of fromItems) {
      if (!merged.includes(sub)) {
        merged.push(sub);
      }
    }
    return merged;
  }, [activeCategory, categoryItems]);

  if (isLoading || !settings) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <LottiePreloader text="أهلاً بكم في مطعم رهيب... جاري تحضير المينيو" size={190} />
      </div>
    );
  }

  const currency = isRtl ? settings.currency : settings.currencyEn;

  return (
    <div className="min-h-screen bg-white flex flex-col pb-24" style={{ backgroundColor: "#ffffff" }}>
      <ThemeSync primaryColor={settings?.primaryColor} />
      {/* Header */}
      <Header settings={settings} />

      {/* Promotional Banner */}
      <Banner message={settings.bannerMessage} active={settings.bannerActive} />

      {/* Hero Promotional Banner for New Dish (shown on Home Categories view) */}
      {!selectedCategoryId && !isSearching && (
        <PromoDishBanner
          banner={settings.promoBanner}
          menuItems={menuItems}
          currency={settings.currency}
          onSelectDish={(dish) => {
            if (dish.categoryId) {
              handleOpenCategory(dish.categoryId);
              if (dish.subcategory) {
                setSelectedSubcategory(dish.subcategory);
              }
            }
            setActiveItem(dish);
          }}
          onExploreMenu={() => {
            const el = document.getElementById("menu-main-content");
            el?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      )}

      {/* Search Bar (Always available for searching any dish across the whole menu) */}
      <div className="max-w-6xl mx-auto w-full px-4 pt-4 pb-2">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute top-3.5 right-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="w-full text-xs sm:text-sm pr-10 pl-16 py-3 bg-white border border-stone-200 rounded-2xl shadow-xs focus:ring-2 focus:ring-[#780000] focus:outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute top-2.5 left-2.5 flex items-center gap-1 text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-600 px-2.5 py-1 rounded-full transition"
            >
              <X className="w-3 h-3" />
              <span>{isRtl ? "مسح" : "Clear"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sticky Category Header & Subcategories Strip (Shown ONLY when inside a category & not searching) */}
      {activeCategory && !isSearching && (
        <div className="sticky top-[92px] sm:top-[95px] z-30 bg-white/95 backdrop-blur-md border-b border-stone-200/80 shadow-2xs">
          <div className="max-w-6xl mx-auto px-4 py-2.5 space-y-2.5">
            {/* Row 1: Back Button + Active Category Title */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={handleBackToCategories}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-800 text-xs font-extrabold transition"
                >
                  <ArrowRight className="w-4 h-4 ltr:rotate-180" />
                  <span>{isRtl ? "الأقسام" : "Categories"}</span>
                </button>
                <h2 className="text-sm sm:text-base font-black text-stone-900 truncate">
                  {(isRtl ? activeCategory.nameAr : activeCategory.nameEn || activeCategory.nameAr).trim()}
                </h2>
              </div>

              <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-stone-100 text-stone-600">
                {isRtl ? `${displayedCategoryItems.length} صنف` : `${displayedCategoryItems.length} items`}
              </span>
            </div>

            {/* Row 2: Subcategories Filter Bar */}
            {activeSubcategories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth pt-1 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setSelectedSubcategory("all")}
                  style={{
                    backgroundColor: selectedSubcategory === "all" ? brandColor : undefined,
                    borderColor: selectedSubcategory === "all" ? brandColor : undefined,
                  }}
                  className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedSubcategory === "all"
                      ? "text-white shadow-xs"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200/70"
                  }`}
                >
                  {isRtl ? "الكل" : "All"}
                </button>
                {activeSubcategories.map((subcat) => {
                  const isSubSelected = selectedSubcategory === subcat;
                  return (
                    <button
                      key={subcat}
                      type="button"
                      onClick={() => setSelectedSubcategory(subcat)}
                      style={{
                        backgroundColor: isSubSelected ? brandColor : undefined,
                        borderColor: isSubSelected ? brandColor : undefined,
                      }}
                      className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        isSubSelected
                          ? "text-white shadow-xs"
                          : "bg-white text-stone-700 hover:bg-stone-50 border border-stone-200"
                      }`}
                    >
                      {subcat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main id="menu-main-content" className="max-w-6xl mx-auto w-full px-4 pt-4 flex-1">
        {isSearching ? (
          /* STATE C: Global Search Results across the entire menu */
          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <p className="text-xs sm:text-sm font-black text-stone-800">
                {isRtl
                  ? `نتائج البحث عن "${searchQuery.trim()}" (${searchResults.length})`
                  : `Search results for "${searchQuery.trim()}" (${searchResults.length})`}
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                style={{ color: brandColor }}
                className="text-xs font-bold hover:underline"
              >
                {isRtl ? "مسح البحث" : "Clear"}
              </button>
            </div>

            {searchResults.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-stone-400 font-bold text-sm">
                  {isRtl ? "لم نعثر على أطباق تطابق بحثك" : "No dishes matched your search"}
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  style={{ color: brandColor }}
                  className="text-xs font-bold underline"
                >
                  {isRtl ? "العودة للمنيو" : "Back to menu"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
                {searchResults.map((item) => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    settings={settings}
                    onSelectItem={setActiveItem}
                  />
                ))}
              </div>
            )}
          </div>
        ) : !activeCategory ? (
          /* STATE A: Home View — Categories Grid ONLY (2 cards per row on mobile) */
          <CategoryGrid
            categories={categories}
            menuItems={menuItems}
            onSelectCategory={handleOpenCategory}
            brandColor={brandColor}
          />
        ) : (
          /* STATE B: Inside Selected Category — All Category Dishes (filtered by subcategory) */
          <div>
            {displayedCategoryItems.length === 0 ? (
              <div className="py-16 text-center space-y-2.5">
                <p className="text-stone-400 font-bold text-sm">
                  {selectedSubcategory !== "all"
                    ? isRtl
                      ? `لا توجد أطباق ضمن تصنيف "${selectedSubcategory}" حالياً`
                      : `No dishes in "${selectedSubcategory}" yet`
                    : isRtl
                    ? "لا توجد أطباق مضافة في هذا القسم حالياً"
                    : "No dishes in this category yet"}
                </p>
                {selectedSubcategory !== "all" ? (
                  <button
                    type="button"
                    onClick={() => setSelectedSubcategory("all")}
                    style={{ color: brandColor }}
                    className="text-xs font-bold underline"
                  >
                    {isRtl ? "عرض جميع أطباق القسم" : "Show all dishes in category"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleBackToCategories}
                    style={{ color: brandColor }}
                    className="text-xs font-bold underline"
                  >
                    {isRtl ? "العودة إلى الأقسام" : "Back to categories"}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
                {displayedCategoryItems.map((item) => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    settings={settings}
                    onSelectItem={setActiveItem}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer with language switch and restaurant info */}
      <Footer settings={settings} />

      {/* Item Customizer Modal */}
      <ItemCustomizerModal
        item={activeItem}
        settings={settings}
        onClose={() => setActiveItem(null)}
      />

      {/* Sliding Cart Drawer */}
      <CartDrawer settings={settings} />

      {/* Customer Profile Drawer (طلباتي السابقة، آرائي، عناويني) */}
      <CustomerProfileDrawer settings={settings} />

      {/* Floating Bottom Cart Bar (matching the sleek pill design in the reference) */}
      {totalItemsCount > 0 && (
        <div className="fixed bottom-4 inset-x-3 sm:inset-x-4 max-w-md mx-auto z-30 animate-fade-in">
          <button
            onClick={() => setIsCartOpen(true)}
            style={{ backgroundColor: settings?.primaryColor || "#780000" }}
            className="w-full text-white px-4 py-3 sm:py-3.5 rounded-2xl sm:rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.3)] flex items-center justify-between border border-white/20 active:scale-98 transition-all hover:brightness-105"
          >
            {/* Bag icon + "عرض السلة (X)" */}
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-white shrink-0">
                <ShoppingBag className="w-4 h-4 text-amber-300" />
              </div>
              <span className="text-xs sm:text-sm font-black tracking-wide">
                {isRtl ? `عرض السلة (${totalItemsCount})` : `View cart (${totalItemsCount})`}
              </span>
            </div>

            {/* Total price + chevron '>' */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-xs sm:text-sm font-black tracking-tight">
                {subtotal.toLocaleString()} {currency}
              </span>
              <ChevronLeft className="w-4 h-4 text-white/90 stroke-[2.5] transform ltr:rotate-180" />
            </div>
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <LanguageProvider>
      <CartProvider>
        <CustomerProvider>
          <Suspense fallback={null}>
            <MenuContent />
          </Suspense>
        </CustomerProvider>
      </CartProvider>
    </LanguageProvider>
  );
}
