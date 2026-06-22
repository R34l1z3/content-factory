import { ProfileForm } from "@/components/ProfileForm";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProfilesPage() {
  const profile = await prisma.businessProfile.findFirst({ orderBy: { updatedAt: "desc" } });

  return <ProfileForm profile={profile} />;
}
