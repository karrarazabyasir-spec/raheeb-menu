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

    // Persist sort_order to Supabase PostgreSQL table
    try {
      const updates = reordered.map((item) =>
        supabaseAdmin
          .from("menu_items")
          .update({ sort_order: item.sortOrder })
          .eq("id", item.id)
      );
      await Promise.all(updates);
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


