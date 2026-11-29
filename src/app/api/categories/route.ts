import { NextResponse } from "next/server";
import { db } from "@/lib/store";
import { Category } from "@/types";
import { supabaseAdmin } from "@/lib/supabase";
import { broadcastLiveEvent } from "@/lib/realtime";

export async function GET() {
  const localCategories = await db.getCategoriesAsync();

  // Also query Supabase table 'categories' and merge
  try {
    const { data: dbCats, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (dbCats && !error && dbCats.length > 0) {
      const dbMap = new Map<string, any>();
      dbCats.forEach((row) => dbMap.set(row.id, row));

      // Build categories strictly from active IDs, prioritizing local store as source of active list if available
      // If local store has categories, we only return categories present in localCategories
      // but enhance them with DB sortOrder / active status.
      // If local is empty, fall back to dbCats.
      if (localCategories.length > 0) {
        const result: Category[] = localCategories.map((c) => {
          const row = dbMap.get(c.id);
          if (row) {
            let nameEn = row.name_en || c.nameEn || c.nameAr;
            let subcategories = c.subcategories;

            if (row.name_en && typeof row.name_en === "string" && row.name_en.startsWith("{")) {
              try {
                const parsed = JSON.parse(row.name_en);
                nameEn = parsed.en || c.nameAr;
                if (Array.isArray(parsed.subs) && (!subcategories || subcategories.length === 0)) {
                  subcategories = parsed.subs;
                }
              } catch {}
            }

            return {
              id: c.id,
              nameAr: row.name_ar || c.nameAr,
              nameEn: nameEn,
              iconName: row.icon_name || c.iconName || "Utensils",
              sortOrder: typeof row.sort_order === "number" ? row.sort_order : c.sortOrder || 1,
              isActive: row.is_active !== false && c.isActive !== false,
              subcategories: subcategories || [],
            };
          }
          return c;
        });

        result.sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999));
        return NextResponse.json(result);
      }

      // If local store was empty, map from dbCats
      const mappedCats: Category[] = dbCats.map((row) => {
        let nameEn = row.name_en || row.name_ar;
        let subcategories: string[] = [];

        if (row.name_en && typeof row.name_en === "string" && row.name_en.startsWith("{")) {
          try {
            const parsed = JSON.parse(row.name_en);
            nameEn = parsed.en || row.name_ar;
            if (Array.isArray(parsed.subs)) {
              subcategories = parsed.subs;
            }
          } catch {}
        }

        return {
          id: row.id,
          nameAr: row.name_ar,
          nameEn: nameEn,
          iconName: row.icon_name || "Utensils",
          sortOrder: row.sort_order || 1,
          isActive: row.is_active !== false,
          subcategories: subcategories,
        };
      });

      mappedCats.sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999));
      return NextResponse.json(mappedCats);
    }
  } catch (err) {
    console.error("Supabase categories fetch error:", err);
  }

  const sorted = [...localCategories].sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999));
  return NextResponse.json(sorted);
}

export async function POST(request: Request) {
  try {
    const categories: Category[] = await request.json();
    categories.forEach((c, idx) => {
      if (typeof c.sortOrder !== "number") {
        c.sortOrder = idx + 1;
      }
    });
    categories.sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999));
    const saved = await db.saveCategories(categories);

    // Sync categories to Supabase 'categories' PostgreSQL table
    try {
      const incomingIds = new Set(categories.map((c) => c.id));

      // Fetch existing DB categories to find any deleted IDs
      const { data: existingRows } = await supabaseAdmin
        .from("categories")
        .select("id");

      if (existingRows && existingRows.length > 0) {
        const idsToDelete = existingRows
          .map((r) => r.id)
          .filter((id) => !incomingIds.has(id));

        if (idsToDelete.length > 0) {
          // Fallback category for orphaned menu items
          const fallbackCatId = categories[0]?.id || "cat-mashawi";

          // Reassign dishes that belonged to the deleted categories
          await supabaseAdmin
            .from("menu_items")
            .update({ category_id: fallbackCatId })
            .in("category_id", idsToDelete);

          // Permanently delete the obsolete categories from Supabase
          const { error: delError } = await supabaseAdmin
            .from("categories")
            .delete()
            .in("id", idsToDelete);

          if (delError) {
            console.error("Error deleting obsolete categories from Supabase:", delError);
          }
        }
      }

      // Upsert the current categories
      const catRows = categories.map((c) => ({
        id: c.id,
        name_ar: c.nameAr,
        name_en: c.subcategories && c.subcategories.length > 0
          ? JSON.stringify({ en: c.nameEn || c.nameAr, subs: c.subcategories })
          : (c.nameEn || c.nameAr),
        icon_name: c.iconName || "Utensils",
        sort_order: c.sortOrder || 1,
        is_active: c.isActive !== false,
      }));

      if (catRows.length > 0) {
        await supabaseAdmin.from("categories").upsert(catRows);
      }
    } catch (catErr) {
      console.error("Categories table sync error:", catErr);
    }

    await broadcastLiveEvent("categories_updated", saved);
    return NextResponse.json(saved);
  } catch (error) {
    return NextResponse.json({ error: "فشل حفظ الأقسام" }, { status: 400 });
  }
}
