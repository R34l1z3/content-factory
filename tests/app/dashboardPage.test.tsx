import { describe, expect, it, vi } from "vitest";
import React from "react";

vi.stubGlobal("React", React);

const { prisma } = vi.hoisted(() => ({
  prisma: {
    businessProfile: {
      findMany: vi.fn().mockResolvedValue([])
    },
    contentFormat: {
      findMany: vi.fn().mockResolvedValue([])
    },
    contentDraft: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0)
    },
    scheduledPost: {
      count: vi.fn().mockResolvedValue(0)
    }
  }
}));

vi.mock("@/lib/db", () => ({ prisma }));

import DashboardPage from "@/app/page";

describe("DashboardPage", () => {
  it("counts draft statuses independently from the recent drafts limit", async () => {
    await DashboardPage();

    expect(prisma.contentDraft.findMany).toHaveBeenCalledWith({ orderBy: { updatedAt: "desc" }, take: 5 });
    expect(prisma.contentDraft.count).toHaveBeenCalledWith({ where: { status: "NeedsReview" } });
    expect(prisma.contentDraft.count).toHaveBeenCalledWith({ where: { status: "Approved" } });
  });
});
