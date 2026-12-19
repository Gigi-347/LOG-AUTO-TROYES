// Déployer avec --no-verify-jwt : le QR token est vérifié ici.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers:{...cors,"Content-Type":"application/json"} });
async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers:cors});
  if (req.method !== "POST") return json({error:"Method not allowed"},405);
  try {
    const body = await req.json();
    if (typeof body.token !== "string" || body.token.length < 24) return json({error:"QR invalide"},400);
    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const db = createClient(url,key);
    const tokenHash = await sha256(body.token);
    const {data:vehicle,error:vErr} = await db.from("vehicles").select("id,registration,make,model,active").eq("qr_token_hash",tokenHash).eq("active",true).maybeSingle();
    if (vErr || !vehicle) return json({error:"QR code invalide ou véhicule inactif"},403);
    if (body.action === "vehicle") return json({vehicle});
    if (body.action !== "fuel") return json({error:"Action inconnue"},400);
    const driver_name = String(body.driver_name||"").trim();
    const station = String(body.station||"").trim();
    const liters = Number(body.liters), total_price = Number(body.total_price), mileage = Number(body.mileage);
    const fuel_date = new Date(body.date);
    if (!driver_name || !station || !Number.isFinite(liters) || liters<=0 || !Number.isFinite(total_price) || total_price<0 || !Number.isInteger(mileage) || mileage<0 || isNaN(fuel_date.getTime())) return json({error:"Informations de plein incomplètes ou invalides"},400);
    const {error} = await db.from("fuel_entries").insert({
      vehicle_id:vehicle.id, driver_name, station, liters, total_price, mileage,
      fuel_date:fuel_date.toISOString(), receipt_path:body.receipt_path||null, note:String(body.note||"").slice(0,1000), status:"pending"
    });
    if (error) throw error;
    return json({ok:true,message:"Plein transmis pour validation"});
  } catch (e) { return json({error:e.message||"Erreur serveur"},500); }
});