import { requireRole } from "@/lib/auth";
import { date } from "@/lib/format";
import type { MediaOwner } from "@/lib/types";
import { Empty, Flash, PageHead, Status, one, type SP } from "@/components/ui";
import { reviewOwner } from "../actions";

export const metadata = { title: "Owner verification" };

type Row = MediaOwner & {
  profiles: { full_name: string; phone: string | null } | null;
  verification_documents: { id: string; doc_type: string; storage_path: string; uploaded_at: string }[];
};

export default async function AdminOwners({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const filter = one(sp.f) ?? "pending";
  const { supabase } = await requireRole("admin");
  let q = supabase.from("media_owners").select("*, profiles(full_name, phone), verification_documents(*)").order("created_at", { ascending: false });
  if (filter !== "all") q = q.eq("verification_status", filter);
  const { data } = await q;
  const owners = (data ?? []) as Row[];

  // Short-lived links so admins can open private verification documents
  const paths = owners.flatMap((o) => o.verification_documents.map((d) => d.storage_path));
  const signed = paths.length ? (await supabase.storage.from("verification-docs").createSignedUrls(paths, 600)).data ?? [] : [];
  const urlFor = new Map(signed.map((s) => [s.path, s.signedUrl]));

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <PageHead eyebrow="Trust & safety" title="Media owner verification" />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <div className="mb-6 flex gap-2 text-sm">
        {["pending", "unsubmitted", "verified", "rejected", "all"].map((f) => (
          <a key={f} href={`?f=${f}`} className={`pill px-4 py-2 ${filter === f ? "bg-ink text-paper" : "bg-card ring-1 ring-line"}`}>{f === "unsubmitted" ? "Not submitted" : f[0].toUpperCase() + f.slice(1)}</a>
        ))}
      </div>
      {owners.length ? (
        <div className="space-y-4">
          {owners.map((o) => (
            <div key={o.id} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-bold">{o.company_name}</p>
                  <p className="text-sm text-muted">
                    {o.profiles?.full_name} · {o.profiles?.phone ?? "no phone"} · Reg {o.registration_number ?? "—"} · Joined {date(o.created_at)}
                  </p>
                  {o.website && <p className="text-sm text-muted">{o.website}</p>}
                </div>
                <Status s={o.verification_status} />
              </div>
              {o.description && <p className="mt-3 text-sm">{o.description}</p>}
              <ul className="mt-4 flex flex-wrap gap-2">
                {o.verification_documents.length ? (
                  o.verification_documents.map((d) => (
                    <li key={d.id}>
                      <a href={urlFor.get(d.storage_path) ?? "#"} target="_blank" rel="noreferrer" className="pill bg-paper px-3 py-1.5 ring-1 ring-line hover:ring-ink">
                        📄 {d.doc_type}
                      </a>
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-muted">No documents uploaded.</li>
                )}
              </ul>
              {o.verification_status !== "verified" || filter === "all" ? (
                <form action={reviewOwner} className="mt-5 flex flex-wrap items-end gap-2 border-t border-line pt-5">
                  <input type="hidden" name="id" value={o.id} />
                  <input name="notes" placeholder="Feedback to the owner (needed when sending back)" className="input min-w-64 flex-1" />
                  <button name="status" value="verified" className="btn-primary">Verify</button>
                  <button name="status" value="rejected" className="btn-ghost">Send back</button>
                </form>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <Empty title="Nothing here" body="No media owners match this filter." />
      )}
    </div>
  );
}
