import { NextResponse } from "next/server";

import { getAuthContext } from "@/lib/data/auth";
import { getNotificationFeed } from "@/lib/data/notifications";

/**
 * Returns the signed-in user's in-app notifications. Requesting the feed also
 * syncs due reminder notifications (idempotent per local day/week).
 */
export async function GET() {
  const context = await getAuthContext();
  if (!context) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const feed = await getNotificationFeed(context);
    return NextResponse.json(feed, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "[api:notifications] failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return NextResponse.json({ error: "Could not load notifications." }, { status: 500 });
  }
}
