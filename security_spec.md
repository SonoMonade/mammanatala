# Babbo Segreto — Firestore Security Specification

## 1. Data Invariants
1. **Strict Secret Assignment Isolation**: `/groups/{groupId}/assignments/{giverId}` is readable (`get`) ONLY by `giverId` while they are a verified member of `groupId`. Listing assignments (`list`) is unconditionally denied (`false`). Self-assignment (`recipientId == giverId`) is strictly forbidden.
2. **Master Gate Membership**: Reading `/groups/{groupId}/members/{memberId}` or `/groups/{groupId}/members/{memberId}/wishlist/{itemId}` requires active membership in `/groups/{groupId}/members/$(request.auth.uid)`.
3. **Self-Only Wishlist Authoring**: Only `memberId == request.auth.uid` can create, update, or delete items in `/groups/{groupId}/members/{memberId}/wishlist/{itemId}`.
4. **Zero PII in Shared Group Collections**: No `email`, `phone`, or `address` fields exist in `/groups/**`.
5. **Atomic Join & Role Integrity**: Creating `/groups/{groupId}/members/{uid}` requires `existsAfter` on both the parent group and `/users/{uid}/memberships/{groupId}`. Self-assigning `role: 'owner'` in `memberships` is rejected unless `getAfter(/groups/{groupId}).data.ownerId == request.auth.uid`.
6. **Temporal & Schema Integrity**: Every string has strict `.size()` bounds, every array (`exclusions`) is bounded (`<= 20`), every document ID passes `isValidId()`, and every `createdAt` / `joinedAt` / `updatedAt` equals `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Group Create**: `{ ownerId: uid, name: "Natale", ..., isAdmin: true }` -> `PERMISSION_DENIED`.
2. **Owner Spoofing on Group Create**: `{ ownerId: "other_uid", name: "Natale", ... }` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Any write with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Assignment Snooping (Cross-User Read)**: User B attempts `get(/groups/g1/assignments/userA)` -> `PERMISSION_DENIED`.
5. **Assignment Scraping (List)**: Group owner or member attempts `list(/groups/g1/assignments)` -> `PERMISSION_DENIED`.
6. **Self-Assignment Draw**: Owner writes assignment with `giverId == recipientId` -> `PERMISSION_DENIED`.
7. **Unauthorized Wishlist Tampering**: User B attempts to create/edit/delete in `/groups/g1/members/userA/wishlist/item1` -> `PERMISSION_DENIED`.
8. **Non-Member Wishlist Reading**: Outsider C attempts to read `/groups/g1/members/userA/wishlist/item1` -> `PERMISSION_DENIED`.
9. **Member Escalation / Exclusion Tampering**: Non-owner member attempts to update another member's `exclusions` or their own `exclusions` -> `PERMISSION_DENIED`.
10. **Self-Assigned Owner Role in Membership**: Non-owner writes `/users/userB/memberships/g1` with `role: "owner"` -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Creating a wishlist item with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Resource Poisoning / Oversized Payload & ID**: Document ID > 128 chars or wishlist `title` > 120 chars or `exclusions.size() > 20` -> `PERMISSION_DENIED`.
