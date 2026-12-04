import { NextResponse } from "next/server";
import { db } from "@/lib/store";
import { Category } from "@/types";
import { supabaseAdmin } from "@/lib/supabase";
import { broadcastLiveEvent } from "@/lib/realtime";

export async function GET() {
  const localCategories = await db.getCategoriesAsync();

  // Query Supabase PostgreSQL table 'categories' as the strongly-consistent source of truth
  try {
    const { data: dbCats, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (dbCats && !error && dbCats.length > 0) {
      const localMap = new Map<string, Category>();
      localCategories.forEach((c) => localMap.set(c.id, c));

      const mappedCats: Category[] = dbCats.map((row) => {
        const local = localMap.get(row.id);
        let nameEn = row.name_en || row.name_ar;
        let subcategories: string[] = local?.subcategories || [];
        let imageUrl: string = local?.imageUrl || "";

        if (row.name_en && typeof row.name_en === "string" && row.name_en.startsWith("{")) {
          try {
            const parsed = JSON.parse(row.name_en);
            nameEn = parsed.en || row.name_ar;
            if (Array.isArray(parsed.subs)) {
              subcategories = parsed.subs;
            }
            if (typeof parsed.img === "string") {
              imageUrl = parsed.img;
            }
          } catch {}
        }

        return {
          id: row.id,
          nameAr: row.name_ar,
          nameEn: nameEn,
          iconName: row.icon_name || local?.iconName || "Utensils",
          sortOrder: typeof row.sort_order === "number" ? row.sort_order : local?.sortOrder || 1,
          isActive: row.is_active !== false,
          subcategories,
          imageUrl,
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

      // Upsert the current categories (always encode subs & img in JSON so edits and removals stay 100% in sync)
      const catRows = categories.map((c) => {
        const encodedMeta = JSON.stringify({
          en: c.nameEn || c.nameAr,
          subs: Array.isArray(c.subcategories) ? c.subcategories : [],
          img: typeof c.imageUrl === "string" ? c.imageUrl.trim() : "",
        });

        return {
          id: c.id,
          name_ar: c.nameAr,
          name_en: encodedMeta,
          icon_name: c.iconName || "Utensils",
          sort_order: c.sortOrder || 1,
          is_active: c.isActive !== false,
        };
      });

      if (catRows.length > 0) {
        const { error: upsertErr } = await supabaseAdmin.from("categories").upsert(catRows);
        if (upsertErr) {
          console.error("Error upserting categories to Supabase:", upsertErr);
        }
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
