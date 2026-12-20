/**
 * Firestore Security Rules Verification Specification (SayurMampir Dirty Dozen Matrix)
 * Verifies that all 12 adversarial payloads fail with PERMISSION_DENIED under firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated order creation',
    collectionPath: '/users/user_a/orders/ORD-3081',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() requires request.auth != null && email_verified == true.',
  },
  {
    id: 2,
    name: 'Unverified email workspace creation',
    collectionPath: '/users/user_a',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Email verification is mandatory for all writes.',
  },
  {
    id: 3,
    name: 'Cross-tenant order list',
    collectionPath: '/users/user_a/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'Restricts list to request.auth.uid == userId && resource.data.ownerId == request.auth.uid.',
  },
  {
    id: 4,
    name: 'OwnerId spoofing on order create',
    collectionPath: '/users/user_a/orders/ORD-3082',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidSayurOrder checks data.ownerId == request.auth.uid.',
  },
  {
    id: 5,
    name: 'Ghost field injection on config create',
    collectionPath: '/users/user_a/config/platform',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'data.keys().hasOnly(...) rejects unknown shadow fields.',
  },
  {
    id: 6,
    name: 'Path variable ID poisoning',
    collectionPath: '/users/user_a/orders/bad$id!',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(orderId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars.',
  },
  {
    id: 7,
    name: 'Client timestamp forgery',
    collectionPath: '/users/user_a/ledger/LED-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'createdAt == request.time strictly enforced on ledger creation.',
  },
  {
    id: 8,
    name: 'Tampering immutable total on order update',
    collectionPath: '/users/user_a/orders/ORD-3081',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'affectedKeys().hasOnly(...) forbids modifying total or invoiceCode.',
  },
  {
    id: 9,
    name: 'Updating terminal settled order',
    collectionPath: '/users/user_a/orders/ORD-3074',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Terminal lock rejects updates when existing status == selesai or dibatalkan.',
  },
  {
    id: 10,
    name: 'Order items array poisoning on belanja order',
    collectionPath: '/users/user_a/orders/ORD-3090',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Validates items size <= 30, non-empty for belanja, and items[0] map structure.',
  },
  {
    id: 11,
    name: 'Oversized string length DoS',
    collectionPath: '/users/user_a',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'displayName size <= 80 and customerAddress <= 160 enforced in isValidWorkspace.',
  },
  {
    id: 12,
    name: 'Orphaned subcollection write without parent workspace',
    collectionPath: '/users/user_a/orders/ORD-3091',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'hasParentWorkspace checks exists(/databases/$(database)/documents/users/$(userId)).',
  },
];
