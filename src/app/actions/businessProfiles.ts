"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { businessProfileInputSchema } from "@/lib/domain/validation";

const workspaceId = "demo-workspace";

export async function saveBusinessProfile(formData: FormData) {
  const input = businessProfileInputSchema.parse(Object.fromEntries(formData.entries()));
  const id = String(formData.get("id") || "demo-profile");

  await prisma.workspace.upsert({
    where: { id: workspaceId },
    update: {},
    create: { id: workspaceId, name: "Demo Workspace" }
  });

  await prisma.businessProfile.upsert({
    where: { id },
    update: input,
    create: {
      id,
      workspaceId,
      ...input
    }
  });

  revalidatePath("/profiles");
  revalidatePath("/");
}
