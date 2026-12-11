import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AssignmentDoc,
  AvatarId,
  GroupDoc,
  MemberDoc,
  MembershipDoc,
  WishlistItemDoc,
} from '../types';
import { generateSecretSantaAssignments, MatchingResult } from '../utils/matching';

function generateGroupCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BS_${code}`;
}

function generateItemId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `w_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function isValidGroupCode(raw: string): boolean {
  return /^[a-zA-Z0-9_\-]{1,128}$/.test(raw.trim());
}

export function buildGroupInviteUrl(groupId: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('group', groupId);
  return url.toString();
}

export function buildGroupWhatsAppUrl(groupName: string, inviteUrl: string): string {
  const message = `Ciao! 🎁 Ti invito al nostro Babbo Segreto "${groupName}".\nApri questo link per entrare nel gruppo, creare il tuo profilo e scrivere la tua lista dei desideri:\n\n${inviteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export async function createGroup(params: {
  ownerUid: string;
  ownerDisplayName: string;
  avatarId: AvatarId;
  name: string;
  budget: string;
  date: string;
  time: string;
  location: string;
  notes: string;
}): Promise<string> {
  const groupId = generateGroupCode();
  const safeGroupName = clampStr(params.name, 100) || 'Babbo Segreto';
  const safeDisplayName = clampStr(params.ownerDisplayName, 60) || 'Organizzatore';
  const path = `groups/${groupId}`;

  try {
    const batch = writeBatch(db);
    const groupRef = doc(db, 'groups', groupId);
    const memberRef = doc(db, 'groups', groupId, 'members', params.ownerUid);
    const membershipRef = doc(db, 'users', params.ownerUid, 'memberships', groupId);

    batch.set(groupRef, {
      ownerId: params.ownerUid,
      name: safeGroupName,
      budget: clampStr(params.budget, 40),
      date: clampStr(params.date, 40),
      time: clampStr(params.time, 20),
      location: clampStr(params.location, 120),
      notes: clampStr(params.notes, 500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(memberRef, {
      uid: params.ownerUid,
      groupId,
      displayName: safeDisplayName,
      avatarId: params.avatarId,
      sizesOrPrefs: '',
      avoid: '',
      exclusions: [],
      wishlistCount: 0,
      hasRevealed: false,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(membershipRef, {
      userId: params.ownerUid,
      groupId,
      groupName: safeGroupName,
      role: 'owner',
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return groupId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchGroupHeader(groupId: string): Promise<GroupDoc | null> {
  const cleanId = groupId.trim();
  if (!isValidGroupCode(cleanId)) return null;
  const path = `groups/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'groups', cleanId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      ownerId: String(d.ownerId ?? ''),
      name: String(d.name ?? 'Babbo Segreto'),
      budget: String(d.budget ?? ''),
      date: String(d.date ?? ''),
      time: String(d.time ?? ''),
      location: String(d.location ?? ''),
      notes: String(d.notes ?? ''),
      status: d.status === 'drawn' ? 'drawn' : 'open',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsAlreadyMember(groupId: string, uid: string): Promise<boolean> {
  const path = `groups/${groupId}/members/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'groups', groupId, 'members', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function joinGroup(params: {
  groupId: string;
  groupName: string;
  uid: string;
  displayName: string;
  avatarId: AvatarId;
}): Promise<void> {
  const safeDisplayName = clampStr(params.displayName, 60) || 'Partecipante';
  const safeGroupName = clampStr(params.groupName, 100) || 'Babbo Segreto';
  const path = `groups/${params.groupId}/members/${params.uid}`;

  try {
    const batch = writeBatch(db);
    const memberRef = doc(db, 'groups', params.groupId, 'members', params.uid);
    const membershipRef = doc(db, 'users', params.uid, 'memberships', params.groupId);

    batch.set(memberRef, {
      uid: params.uid,
      groupId: params.groupId,
      displayName: safeDisplayName,
      avatarId: params.avatarId,
      sizesOrPrefs: '',
      avoid: '',
      exclusions: [],
      wishlistCount: 0,
      hasRevealed: false,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(membershipRef, {
      userId: params.uid,
      groupId: params.groupId,
      groupName: safeGroupName,
      role: 'member',
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function forwardListenerError(
  error: unknown,
  op: OperationType,
  path: string,
  onError?: (err: Error) => void
): void {
  try {
    handleFirestoreError(error, op, path);
  } catch (structuredErr) {
    const errObj =
      structuredErr instanceof Error ? structuredErr : new Error(String(structuredErr));
    if (onError) {
      onError(errObj);
    } else {
      throw errObj;
    }
  }
}

export function subscribeUserMemberships(
  uid: string,
  onData: (memberships: MembershipDoc[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `users/${uid}/memberships`;
  const q = query(
    collection(db, 'users', uid, 'memberships'),
    where('userId', '==', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MembershipDoc[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          userId: String(data.userId ?? uid),
          groupId: String(data.groupId ?? d.id),
          groupName: String(data.groupName ?? 'Babbo Segreto'),
          role: data.role === 'owner' ? 'owner' : 'member',
        };
      });
      onData(items);
    },
    (error) => {
      forwardListenerError(error, OperationType.LIST, path, onError);
    }
  );
}

export function subscribeGroup(
  groupId: string,
  onData: (group: GroupDoc | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `groups/${groupId}`;
  return onSnapshot(
    doc(db, 'groups', groupId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        id: snap.id,
        ownerId: String(d.ownerId ?? ''),
        name: String(d.name ?? 'Babbo Segreto'),
        budget: String(d.budget ?? ''),
        date: String(d.date ?? ''),
        time: String(d.time ?? ''),
        location: String(d.location ?? ''),
        notes: String(d.notes ?? ''),
        status: d.status === 'drawn' ? 'drawn' : 'open',
      });
    },
    (error) => {
      forwardListenerError(error, OperationType.GET, path, onError);
    }
  );
}

export function subscribeMembers(
  groupId: string,
  onData: (members: MemberDoc[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `groups/${groupId}/members`;
  const q = query(
    collection(db, 'groups', groupId, 'members'),
    where('groupId', '==', groupId),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MemberDoc[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid ?? d.id),
          groupId: String(data.groupId ?? groupId),
          displayName: String(data.displayName ?? 'Partecipante'),
          avatarId: (['santa', 'reindeer', 'elf', 'snowman', 'hat', 'star'].includes(
            String(data.avatarId)
          )
            ? data.avatarId
            : 'santa') as AvatarId,
          sizesOrPrefs: String(data.sizesOrPrefs ?? ''),
          avoid: String(data.avoid ?? ''),
          exclusions: Array.isArray(data.exclusions)
            ? data.exclusions.filter((x): x is string => typeof x === 'string')
            : [],
          wishlistCount: typeof data.wishlistCount === 'number' ? data.wishlistCount : 0,
          hasRevealed: Boolean(data.hasRevealed),
        };
      });
      items.sort((a, b) => a.displayName.localeCompare(b.displayName, 'it'));
      onData(items);
    },
    (error) => {
      forwardListenerError(error, OperationType.LIST, path, onError);
    }
  );
}

export function subscribeWishlist(
  groupId: string,
  memberId: string,
  onData: (items: WishlistItemDoc[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `groups/${groupId}/members/${memberId}/wishlist`;
  const q = query(
    collection(db, 'groups', groupId, 'members', memberId, 'wishlist'),
    where('ownerId', '==', memberId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: WishlistItemDoc[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? memberId),
          title: String(data.title ?? ''),
          detail: String(data.detail ?? ''),
          url: String(data.url ?? ''),
        };
      });
      onData(items);
    },
    (error) => {
      forwardListenerError(error, OperationType.LIST, path, onError);
    }
  );
}

export function subscribeMyAssignment(
  groupId: string,
  myUid: string,
  onData: (assignment: AssignmentDoc | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `groups/${groupId}/assignments/${myUid}`;
  return onSnapshot(
    doc(db, 'groups', groupId, 'assignments', myUid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        groupId: String(d.groupId ?? groupId),
        giverId: String(d.giverId ?? myUid),
        recipientId: String(d.recipientId ?? ''),
      });
    },
    (error) => {
      forwardListenerError(error, OperationType.GET, path, onError);
    }
  );
}

export async function addWishlistItem(
  groupId: string,
  myUid: string,
  currentCount: number,
  payload: { title: string; detail: string; url: string }
): Promise<void> {
  const itemId = generateItemId();
  const safeTitle = clampStr(payload.title, 120);
  if (!safeTitle) return;

  const path = `groups/${groupId}/members/${myUid}/wishlist/${itemId}`;
  try {
    const batch = writeBatch(db);
    const itemRef = doc(db, 'groups', groupId, 'members', myUid, 'wishlist', itemId);
    const memberRef = doc(db, 'groups', groupId, 'members', myUid);

    batch.set(itemRef, {
      ownerId: myUid,
      title: safeTitle,
      detail: clampStr(payload.detail, 200),
      url: clampStr(payload.url, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(memberRef, {
      wishlistCount: Math.min(100, currentCount + 1),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWishlistItem(
  groupId: string,
  myUid: string,
  itemId: string,
  currentCount: number
): Promise<void> {
  const path = `groups/${groupId}/members/${myUid}/wishlist/${itemId}`;
  try {
    const batch = writeBatch(db);
    const itemRef = doc(db, 'groups', groupId, 'members', myUid, 'wishlist', itemId);
    const memberRef = doc(db, 'groups', groupId, 'members', myUid);

    batch.delete(itemRef);
    batch.update(memberRef, {
      wishlistCount: Math.max(0, currentCount - 1),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateMyProfile(
  groupId: string,
  myUid: string,
  patch: {
    displayName: string;
    avatarId: AvatarId;
    sizesOrPrefs: string;
    avoid: string;
  }
): Promise<void> {
  const path = `groups/${groupId}/members/${myUid}`;
  const safeName = clampStr(patch.displayName, 60);
  if (!safeName) return;

  try {
    await updateDoc(doc(db, 'groups', groupId, 'members', myUid), {
      displayName: safeName,
      avatarId: patch.avatarId,
      sizesOrPrefs: clampStr(patch.sizesOrPrefs, 300),
      avoid: clampStr(patch.avoid, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markMyRevealDone(groupId: string, myUid: string): Promise<void> {
  const path = `groups/${groupId}/members/${myUid}`;
  try {
    await updateDoc(doc(db, 'groups', groupId, 'members', myUid), {
      hasRevealed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGroupDetails(
  groupId: string,
  ownerUid: string,
  patch: {
    name: string;
    budget: string;
    date: string;
    time: string;
    location: string;
    notes: string;
  }
): Promise<void> {
  const path = `groups/${groupId}`;
  const safeName = clampStr(patch.name, 100) || 'Babbo Segreto';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'groups', groupId), {
      name: safeName,
      budget: clampStr(patch.budget, 40),
      date: clampStr(patch.date, 40),
      time: clampStr(patch.time, 20),
      location: clampStr(patch.location, 120),
      notes: clampStr(patch.notes, 500),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', ownerUid, 'memberships', groupId), {
      groupName: safeName,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMemberExclusion(
  groupId: string,
  giver: MemberDoc,
  target: MemberDoc,
  reciprocal: boolean
): Promise<void> {
  const path = `groups/${groupId}/members/${giver.uid}`;
  const isExcluded = giver.exclusions.includes(target.uid);
  const nextGiverExclusions = isExcluded
    ? giver.exclusions.filter((id) => id !== target.uid)
    : [...giver.exclusions, target.uid].slice(0, 20);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'groups', groupId, 'members', giver.uid), {
      exclusions: nextGiverExclusions,
      updatedAt: serverTimestamp(),
    });

    if (reciprocal) {
      const nextTargetExclusions = isExcluded
        ? target.exclusions.filter((id) => id !== giver.uid)
        : Array.from(new Set([...target.exclusions, giver.uid])).slice(0, 20);
      batch.update(doc(db, 'groups', groupId, 'members', target.uid), {
        exclusions: nextTargetExclusions,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function runSecretDraw(
  groupId: string,
  members: MemberDoc[]
): Promise<MatchingResult> {
  const participants = members.map((m) => ({
    id: m.uid,
    name: m.displayName,
    exclusions: m.exclusions,
  }));

  const result = generateSecretSantaAssignments(participants);
  if (!result.success || !result.assignments) {
    return result;
  }

  const path = `groups/${groupId}/assignments`;
  try {
    // Batch 1: Clear any prior assignments so Batch 2 performs clean creates with immutable createdAt
    const clearBatch = writeBatch(db);
    for (const m of members) {
      clearBatch.delete(doc(db, 'groups', groupId, 'assignments', m.uid));
    }
    await clearBatch.commit();

    // Batch 2: Atomically write fresh secret assignments, mark group drawn, and reset reveal flags
    const drawBatch = writeBatch(db);
    for (const m of members) {
      const recipientId = result.assignments[m.uid];
      drawBatch.set(doc(db, 'groups', groupId, 'assignments', m.uid), {
        groupId,
        giverId: m.uid,
        recipientId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      drawBatch.update(doc(db, 'groups', groupId, 'members', m.uid), {
        hasRevealed: false,
        updatedAt: serverTimestamp(),
      });
    }
    drawBatch.update(doc(db, 'groups', groupId), {
      status: 'drawn',
      updatedAt: serverTimestamp(),
    });

    await drawBatch.commit();
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
