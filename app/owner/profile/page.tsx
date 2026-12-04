import { requireOwner } from "@/lib/auth";
import { date } from "@/lib/format";
import { Flash, PageHead, Status, one, type SP } from "@/components/ui";
import { saveCompany, submitForVerification, uploadVerificationDoc } from "../actions";

export const metadata = { title: "Company profile" };

const DOC_TYPES = [
  "Company registration (CIPC)",
  "B-BBEE certificate / affidavit",
  "Tax clearance (SARS PIN)",
  "Proof of media ownership / site lease",
  "Outdoor advertising permit",
  "Broadcast licence (ICASA)",
  "Director ID",
  "Other",
];

export default async function OwnerProfile({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { supabase, owner } = await requireOwner();
  const { data: docs } = await supabase.from("verification_documents").select("*").eq("owner_id", owner.id).order("uploaded_at", { ascending: false });
  const canSubmit = ["unsubmitted", "rejected"].includes(owner.verification_status);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHead eyebrow="Media owner" title="Company profile & verification" action={<Status s={owner.verification_status} />} />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      {owner.verification_status === "rejected" && owner.verification_notes && (
        <div className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-900 ring-1 ring-red-200">
          <p className="font-semibold">Feedback from MFX</p>
          <p className="mt-1">{owner.verification_notes}</p>
        </div>
      )}

      <form action={saveCompany} className="card space-y-4 p-6">
        <h2 className="text-xl font-bold">Company details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="company_name">Company name</label>
            <input id="company_name" name="company_name" defaultValue={owner.company_name} required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="registration_number">Registration number</label>
            <input id="registration_number" name="registration_number" defaultValue={owner.registration_number ?? ""} placeholder="e.g. 2015/123456/07" className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="website">Website</label>
          <input id="website" name="website" defaultValue={owner.website ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="description">About your media (shown on your listings)</label>
          <textarea id="description" name="description" rows={4} defaultValue={owner.description ?? ""} className="input" />
        </div>
        <button className="btn-dark">Save details</button>
      </form>

      <div className="card mt-6 p-6">
        <h2 className="text-xl font-bold">Verification documents</h2>
        <p className="mt-1 text-sm text-muted">Only you and the MFX team can see these. We usually need company registration, tax clearance and proof that you own or lease the media.</p>

        <ul className="mt-5 divide-y divide-line rounded-xl border border-line">
          {docs?.length ? (
            docs.map((d) => (
              <li key={d.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="font-medium">{d.doc_type}</span>
                <span className="text-muted">{d.storage_path.split("/").pop()?.replace(/^\d+-/, "")} · {date(d.uploaded_at)}</span>
              </li>
            ))
          ) : (
            <li className="px-4 py-6 text-center text-sm text-muted">No documents uploaded yet.</li>
          )}
        </ul>

        {owner.verification_status !== "verified" && (
          <form action={uploadVerificationDoc} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
            <div>
              <label className="label" htmlFor="doc_type">Document type</label>
              <select id="doc_type" name="doc_type" className="input">
                {DOC_TYPES.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="file">File (PDF or image, max 8 MB)</label>
              <input id="file" name="file" type="file" accept=".pdf,image/*" required className="input file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-3 file:py-1 file:text-xs file:font-semibold file:text-paper" />
            </div>
            <button className="btn-ghost">Upload</button>
          </form>
        )}

        {canSubmit && (
          <form action={submitForVerification} className="mt-6 border-t border-line pt-6">
            <button className="btn-primary">Submit for verification</button>
          </form>
        )}
        {owner.verification_status === "pending" && <p className="mt-6 border-t border-line pt-6 text-sm text-muted">Submitted. MFX is reviewing your documents.</p>}
        {owner.verification_status === "verified" && <p className="mt-6 border-t border-line pt-6 text-sm font-semibold text-emerald-800">✓ Verified on {date(owner.verified_at)}</p>}
      </div>
    </div>
  );
}
