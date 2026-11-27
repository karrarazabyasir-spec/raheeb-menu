import { NextResponse } from "next/server";
import { db } from "@/lib/store";
import { broadcastLiveEvent } from "@/lib/realtime";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Accept { items: [...] } or { orderedIds: [...] } or direct array [...]
    const itemsOrIds = body.items || body.orderedIds || (Array.isArray(body) ? body : null);
    if (!Array.isArray(itemsOrIds)) {
      return NextResponse.json({ error: "بيانات الترتيب غير صالحة" }, { status: 400 });
    }

    const reordered = await db.reorderMenuItems(itemsOrIds);

    // Persist sort_order to Supabase PostgreSQL table via tags: ['order:<number>', ...]
    try {
      const { data: currentRows } = await supabaseAdmin
        .from("menu_items")
        .select("id, tags");

      if (currentRows && currentRows.length > 0) {
        const tagsMap = new Map<string, string[]>();
        currentRows.forEach((r) => tagsMap.set(r.id, r.tags || []));

        const updates = reordered.map((item) => {
          const existingTags = tagsMap.get(item.id) || [];
          const cleanTags = existingTags.filter(
            (t: string) => typeof t === "string" && !t.startsWith("order:")
          );
          const finalTags =
            typeof item.sortOrder === "number"
              ? [...cleanTags, `order:${item.sortOrder}`]
              : cleanTags;

          return supabaseAdmin
            .from("menu_items")
            .update({ tags: finalTags })
            .eq("id", item.id);
        });

        await Promise.all(updates);
      }
    } catch (supaErr) {
      console.error("Supabase reorder sync error:", supaErr);
    }

    await broadcastLiveEvent("menu_updated", reordered);

    return NextResponse.json({ success: true, items: reordered });
  } catch (error) {
    console.error("Reorder menu items error:", error);
    return NextResponse.json({ error: "فشل حفظ ترتيب الأصناف" }, { status: 500 });
  }
}


