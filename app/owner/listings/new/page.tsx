import { requireOwner } from "@/lib/auth";
import ListingForm from "@/components/ListingForm";
import { Flash, PageHead, one, type SP } from "@/components/ui";
import { createListing } from "../../actions";

export const metadata = { title: "New listing" };

export default async function NewListing({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  await requireOwner();
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHead eyebrow="Inventory" title="Add a listing" sub="Describe one piece of media: a site, a screen, a radio slot, an ad size in a publication." />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <ListingForm action={createListing} />
    </div>
  );
}
