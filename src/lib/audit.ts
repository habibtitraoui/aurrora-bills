import { headers } from 'next/headers';
import { auditLogs, db } from '@/db';
import { getClientIp } from './rate-limit';

type AuditInput = {
  adminId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
};

/**
 * Records an administrative action. Never throws: a failing audit write
 * must not roll back the business operation that was already committed.
 */
export async function logAudit(input: AuditInput): Promise<void> {
  try {
    const requestHeaders = await headers();
    await db.insert(auditLogs).values({
      adminUserId: input.adminId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      metadata: input.metadata ?? null,
      ipAddress: getClientIp(requestHeaders),
      userAgent: requestHeaders.get('user-agent'),
    });
  } catch (error) {
    console.error('[audit] failed to record action', input.action, error);
  }
}
