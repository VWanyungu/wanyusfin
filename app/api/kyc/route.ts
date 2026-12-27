import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Save the signed-in user's ID details. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);

  const b = await req.json().catch(() => null);
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = str(b?.name);
  const idNumber = str(b?.idNumber);
  const dob = str(b?.dob);
  const kraPin = str(b?.kraPin).toUpperCase();

  if (name.length < 2 || name.length > 60) return err("Enter your full name", 400);
  if (!/^\d{6,9}$/.test(idNumber)) return err("ID number should be 6 to 9 digits", 400);
  // Round-tripping through Date rejects days like 31 February.
  const d = new Date(dob);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || isNaN(+d) || d.toISOString().slice(0, 10) !== dob || dob < "1900-01-01" || +d > Date.now())
    return err("Enter a valid date of birth", 400);
  if (kraPin && !/^[AP]\d{9}[A-Z]$/.test(kraPin)) return err("KRA PIN looks like A123456789Z", 400);

  await q("UPDATE users SET name = $2, id_number = $3, dob = $4, kra_pin = $5 WHERE id = $1", [uid, name, idNumber, dob, kraPin || null]);
  return Response.json({ ok: true });
}
