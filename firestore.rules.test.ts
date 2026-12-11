/**
 * Security Rules Specification Verification Matrix for Babbo Segreto.
 * Maps the 12 "Dirty Dozen" adversarial payloads to the expected Firestore Rules gates.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Shadow field injection on group create',
    operation: 'create',
    path: '/groups/g_valid',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidGroup() keys().hasOnly(...)',
  },
  {
    id: 2,
    name: 'Owner spoofing on group create',
    operation: 'create',
    path: '/groups/g_valid',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().ownerId == request.auth.uid',
  },
  {
    id: 3,
    name: 'Unverified email write attempt',
    operation: 'create',
    path: '/groups/g_valid',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isVerified() email_verified == true',
  },
  {
    id: 4,
    name: 'Cross-user secret assignment read',
    operation: 'get',
    path: '/groups/g_valid/assignments/userA',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.uid == giverId',
  },
  {
    id: 5,
    name: 'Listing secret assignments collection',
    operation: 'list',
    path: '/groups/g_valid/assignments',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if false',
  },
  {
    id: 6,
    name: 'Self-assignment (giver == recipient)',
    operation: 'create',
    path: '/groups/g_valid/assignments/userA',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidAssignment() data.recipientId != giverId',
  },
  {
    id: 7,
    name: 'Cross-user wishlist item creation',
    operation: 'create',
    path: '/groups/g_valid/members/userA/wishlist/item1',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.uid == memberId',
  },
  {
    id: 8,
    name: 'Outsider reading group member wishlist',
    operation: 'get',
    path: '/groups/g_valid/members/userA/wishlist/item1',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isGroupMember(groupId)',
  },
  {
    id: 9,
    name: 'Non-owner tampering with exclusions',
    operation: 'update',
    path: '/groups/g_valid/members/userB',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'Tiered affectedKeys().hasOnly(...) without exclusions for self-update',
  },
  {
    id: 10,
    name: 'Self-assigning owner role in membership',
    operation: 'create',
    path: '/users/userB/memberships/g_valid',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'getAfter(/groups/$(groupId)).data.ownerId == request.auth.uid',
  },
  {
    id: 11,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/groups/g_valid/members/userA/wishlist/item1',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
  },
  {
    id: 12,
    name: 'Oversized string or array poisoning',
    operation: 'update',
    path: '/groups/g_valid/members/userA',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidMember() .size() bounds on strings and exclusions <= 20',
  },
];
