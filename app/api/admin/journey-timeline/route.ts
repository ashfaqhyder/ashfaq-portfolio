import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { defaultTimeline, markers, type TimelineSettings } from "@/lib/timeline";

export const dynamic = "force-dynamic";
const ref = () => adminDb.collection("site").doc("journeyTimeline");
const text = z.string().trim().min(1).max(500);
const fields = z.object({
  label: text, title: text, date: text, month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  marker: z.enum(markers), subtitle: z.string().max(2000), logo: z.string().max(4000),
});
const settingsSchema = z.object({
  custom: z.array(fields.extend({id:text})).max(250),
  overrides: z.record(z.string().startsWith("entry-"), fields.partial()),
  initial: z.string().max(500),
});
async function isAdmin(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return false;
  const claims = await adminAuth.verifyIdToken(token).catch(() => null);
  return claims?.admin === true;
}
export async function GET(request: Request) {
  try {
    const data = (await ref().get()).data();
    const settings: TimelineSettings = data?.settings ?? defaultTimeline;
    if (Object.keys(settings.overrides).length && !(await isAdmin(request))) {
      const published = await adminDb.collection("experience").where("published","==",true).select().get();
      const ids = new Set(published.docs.map(item=>"entry-"+item.id));
      settings.overrides = Object.fromEntries(Object.entries(settings.overrides).filter(([id])=>ids.has(id)));
    }
    return NextResponse.json({settings, revision:data?.revision ?? 0}, {headers:{"Cache-Control":"private, no-store"}});
  } catch {
    return NextResponse.json({error:"Could not read timeline settings."},{status:503});
  }
}
export async function POST(request: Request) {
  if (!(await isAdmin(request))) return NextResponse.json({error:"Admin access required."},{status:403});
  const parsed = z.object({settings:settingsSchema,revision:z.number().int().nonnegative()})
    .safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({error:"Check the milestone fields before saving."},{status:400});
  const {settings,revision}=parsed.data;
  const ids = settings.custom.map(item=>item.id);
  if (new Set(ids).size !== ids.length || ids.some(id => id.startsWith("entry-"))) {
    return NextResponse.json({error:"Milestone IDs must be unique."},{status:400});
  }
  try {
    const saved=await adminDb.runTransaction(async transaction=>{
      const document=ref();
      const snapshot=await transaction.get(document);
      if ((snapshot.data()?.revision ?? 0)!==revision) return false;
      transaction.set(document,{settings,revision:revision+1});
      return true;
    });
    return saved ? NextResponse.json({revision:revision+1}) :
      NextResponse.json({error:"The timeline changed in another session. Reload before saving."},{status:409});
  } catch {
    return NextResponse.json({error:"Could not save the timeline. Your edits are still in the preview."},{status:503});
  }
}
