"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { adminAction, UserError } from "@/lib/action";
import { audit, importStorageAudit } from "@/lib/audit";
import { getFeatures } from "@/lib/features";

export const importAuditFromStorage = adminAction(z.object({}), async (_input, admin) => {
  if (!(await getFeatures()).auditTable) throw new UserError("The admin_audit_log migration must be applied first.");
  const count = await importStorageAudit();
  await audit(admin, { action: "audit.import_storage", targetType: "audit", after: { count } });
  revalidatePath("/audit");
  return { ok: true, message: `${count} entr${count === 1 ? "y" : "ies"} imported into the table` };
});
