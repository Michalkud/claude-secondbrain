import { getFeedItems } from "@/lib/vault";
import { FeedSelector } from "@/components/FeedSelector";

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const items = await getFeedItems();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <FeedSelector items={items} />
    </div>
  );
}
