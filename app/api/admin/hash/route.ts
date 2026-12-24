import { NextResponse } from "next/server";
import { defaults, validSettings } from "@/components/companion/settings";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    const data = (await adminDb.collection("site").doc("hash").get()).data();
    const settings = { ...defaults, ...data };
    return NextResponse.json(
      validSettings(settings)
        ? { avatar: settings.avatar, movement: settings.movement }
        : defaults,
    );
  } catch {
    return NextResponse.json(
      { error: "Couldn’t load HASH settings." },
      { status: 503 },
    );
  }
}
export async function PUT(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token)
    return NextResponse.json({ error: "Sign in to the CMS." }, { status: 401 });
  try {
    const { adminAuth, adminDb } = await import("@/lib/firebase/admin");
    const user = await adminAuth.verifyIdToken(token, true).catch(() => null);
    if (user?.admin !== true)
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    const data = await req.json().catch(() => null);
    if (!validSettings(data))
      return NextResponse.json(
        { error: "Choose a listed avatar and movement." },
        { status: 400 },
      );
    const settings = { avatar: data.avatar, movement: data.movement };
    await adminDb.collection("site").doc("hash").set(settings, { merge: true });
    return NextResponse.json(settings);
  } catch {
    return NextResponse.json(
      { error: "Couldn’t save HASH settings." },
      { status: 503 },
    );
  }
}
