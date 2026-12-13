/**
 * Phase 0 Security Rules Verification Matrix (Dirty Dozen)
 * Validates that every adversarial payload violates at least one explicit gate
 * in firestore.rules and results in PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expectedResult: 'PERMISSION_DENIED';
  description: string;
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'P1_OWNER_SPOOF',
    collection: 'visitors',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject visitor creation when ownerId != request.auth.uid',
    payload: { ownerId: 'victim_uid_123', fullName: 'Juan Pérez' }
  },
  {
    id: 'P2_SHADOW_FIELD',
    collection: 'visitors',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject shadow field injection via keys().hasOnly() & affectedKeys().hasOnly()',
    payload: { fullName: 'Juan Pérez', shadowAdminFlag: true }
  },
  {
    id: 'P3_ID_POISONING',
    collection: 'services',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject malformed or oversized document IDs via isValidId()',
    payload: { docId: 'invalid/id$with*chars', title: 'Culto' }
  },
  {
    id: 'P4_PII_CROSS_READ',
    collection: 'visitors',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Block reading another owner visitor PII document',
    payload: { targetOwnerId: 'other_user', callerUid: 'attacker_user' }
  },
  {
    id: 'P5_UNSCOPED_LIST',
    collection: 'visitors',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject list queries not scoped to resource.data.ownerId == request.auth.uid',
    payload: { queryFilter: 'none' }
  },
  {
    id: 'P6_ORPHAN_FOLLOWUP',
    collection: 'followups',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject followup pointing to non-existent visitorId via exists() & get()',
    payload: { visitorId: 'non_existent_visitor', type: 'Llamada' }
  },
  {
    id: 'P7_NON_ATOMIC_FOLLOWUP',
    collection: 'followups',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject followup created without atomic parent visitor updatedAt == request.time via getAfter()',
    payload: { visitorId: 'valid_visitor', batchUpdateParent: false }
  },
  {
    id: 'P8_TIMESTAMP_FORGERY',
    collection: 'services',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject client-forged createdAt not equal to request.time',
    payload: { createdAt: '2020-01-01T00:00:00Z' }
  },
  {
    id: 'P9_IMMUTABLE_MUTATION',
    collection: 'activities',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject changing ownerId or createdAt during update',
    payload: { ownerId: 'new_owner_uid' }
  },
  {
    id: 'P10_TERMINAL_STATE_BYPASS',
    collection: 'activities',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject updating activity already in Realizada or Cancelada terminal status',
    payload: { existingStatus: 'Realizada', title: 'Modified After Completion' }
  },
  {
    id: 'P11_PAYLOAD_OVERFLOW',
    collection: 'visitors',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reject oversized strings exceeding maxLength bounds',
    payload: { prayerRequest: 'x'.repeat(501) }
  },
  {
    id: 'P12_UNVERIFIED_ADMIN_SPOOF',
    collection: 'admins',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Block client writes to /admins collection and unverified email claims',
    payload: { role: 'superadmin', email_verified: false }
  }
];
