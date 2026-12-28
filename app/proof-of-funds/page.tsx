import { ArchivePage } from "@/app/components/ArchivePage";
import { listFunds } from "@/lib/funds-store";
import { pageMetadata } from "@/lib/site-metadata";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "/proof-of-funds", "Proof of Funds",
  "Explore GreenPune's community contributions, in-kind sponsorships, expenses and supporting documents."
);

export default async function ProofOfFundsPage() {
  return <ArchivePage funds={await listFunds()} />;
}
