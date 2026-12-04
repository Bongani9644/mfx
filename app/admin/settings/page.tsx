import { requireRole } from "@/lib/auth";
import { Flash, PageHead, one, type SP } from "@/components/ui";
import { saveCommission } from "../actions";

export const metadata = { title: "Settings" };

export default async function AdminSettings({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const { data } = await supabase.from("platform_settings").select("value").eq("key", "commission_rate").single();
  const pct = Math.round(Number(data?.value ?? 0.15) * 10000) / 100;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <PageHead eyebrow="MFX admin" title="Settings" />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <form action={saveCommission} className="card space-y-4 p-6">
        <h2 className="text-xl font-bold">MFX commission</h2>
        <p className="text-sm text-muted">
          The share MFX keeps from each booking. It is taken out of the price the media owner lists, so buyers only ever see one all-in price. Changes apply to
          new bookings only.
        </p>
        <div className="flex max-w-xs items-center gap-2">
          <input name="rate" type="number" step="0.5" min={0} max={50} defaultValue={pct} className="input" />
          <span className="font-semibold">%</span>
        </div>
        <button className="btn-dark">Save</button>
      </form>
    </div>
  );
}
