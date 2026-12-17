import { auth } from "@clerk/nextjs/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Les routes API ne doivent pas déduire le rôle d'un paramètre client. */
export async function hasActiveRole(allowedRoles: readonly UserRole[]): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;
  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: { role: true, isActive: true },
  });
  return Boolean(user?.isActive && allowedRoles.includes(user.role));
}
