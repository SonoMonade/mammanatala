export type AvatarId = 'santa' | 'reindeer' | 'elf' | 'snowman' | 'hat' | 'star';

export interface GroupDoc {
  id: string;
  ownerId: string;
  name: string;
  budget: string;
  date: string;
  time: string;
  location: string;
  notes: string;
  status: 'open' | 'drawn';
}

export interface MemberDoc {
  uid: string;
  groupId: string;
  displayName: string;
  avatarId: AvatarId;
  sizesOrPrefs: string;
  avoid: string;
  exclusions: string[];
  wishlistCount: number;
  hasRevealed: boolean;
}

export interface WishlistItemDoc {
  id: string;
  ownerId: string;
  title: string;
  detail: string;
  url: string;
}

export interface AssignmentDoc {
  groupId: string;
  giverId: string;
  recipientId: string;
}

export interface MembershipDoc {
  userId: string;
  groupId: string;
  groupName: string;
  role: 'owner' | 'member';
}

/** Minimal shape used by the backtracking matching algorithm */
export interface Participant {
  id: string;
  name: string;
  exclusions: string[];
}

export type AppViewTab = 'profilo' | 'partecipanti' | 'gestisci';
