import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  AlertTriangle,
  FolderKanban,
  LogOut,
  RefreshCw,
  Settings,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { auth } from './firebase';
import {
  AppViewTab,
  AssignmentDoc,
  GroupDoc,
  MemberDoc,
  MembershipDoc,
  WishlistItemDoc,
} from './types';
import {
  isValidGroupCode,
  subscribeGroup,
  subscribeMembers,
  subscribeMyAssignment,
  subscribeUserMemberships,
  subscribeWishlist,
} from './services/groupsService';
import { AuthScreen } from './components/AuthScreen';
import { GroupMembersView } from './components/GroupMembersView';
import { GroupsHomeView } from './components/GroupsHomeView';
import { MyProfileView } from './components/MyProfileView';
import { OrganizerView } from './components/OrganizerView';
import { ToastContainer, ToastItem } from './components/Toast';

function readGroupCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('group');
  if (!raw || !isValidGroupCode(raw)) return null;
  return raw.trim();
}

function formatReadableError(err: Error): string {
  try {
    const parsed = JSON.parse(err.message) as { error?: string; operationType?: string; path?: string };
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('permission')) {
        return `Permessi insufficienti durante la lettura (${parsed.operationType ?? 'read'} su ${parsed.path ?? 'database'}).`;
      }
      return parsed.error;
    }
  } catch {
    // plain error string
  }
  return err.message || 'Errore di connessione al database.';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(
    readGroupCodeFromUrl
  );
  const [memberships, setMemberships] = useState<MembershipDoc[]>([]);
  const [membershipsLoaded, setMembershipsLoaded] = useState(false);
  const hasAutoOpenedRef = useRef(false);

  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppViewTab>('profilo');

  const [group, setGroup] = useState<GroupDoc | null>(null);
  const [groupLoaded, setGroupLoaded] = useState(false);
  const [members, setMembers] = useState<MemberDoc[]>([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [myWishlist, setMyWishlist] = useState<WishlistItemDoc[]>([]);
  const [myAssignment, setMyAssignment] = useState<AssignmentDoc | null>(null);
  const [recipientWishlist, setRecipientWishlist] = useState<WishlistItemDoc[]>([]);

  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleListenerError = useCallback((err: Error) => {
    setSyncError(formatReadableError(err));
  }, []);

  // 1. Auth readiness gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setSyncError(null);
      if (!firebaseUser) {
        hasAutoOpenedRef.current = false;
        setMemberships([]);
        setMembershipsLoaded(false);
        setActiveGroupId(null);
        setGroup(null);
        setGroupLoaded(false);
        setMembers([]);
        setMembersLoaded(false);
        setMyWishlist([]);
        setMyAssignment(null);
        setRecipientWishlist([]);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  // 2. Subscribe to user's joined groups
  useEffect(() => {
    if (!authReady || !uid) return;
    setSyncError(null);
    const unsub = subscribeUserMemberships(
      uid,
      (items) => {
        setMemberships(items);
        setMembershipsLoaded(true);
      },
      (err) => {
        setMembershipsLoaded(true);
        handleListenerError(err);
      }
    );
    return unsub;
  }, [authReady, uid, retryKey, handleListenerError]);

  // Auto-open single group ONCE on initial load (never snap back after user clicks "I miei gruppi")
  useEffect(() => {
    if (!membershipsLoaded || hasAutoOpenedRef.current || activeGroupId || pendingInviteCode) {
      return;
    }
    hasAutoOpenedRef.current = true;
    if (memberships.length === 1) {
      setActiveGroupId(memberships[0].groupId);
    }
  }, [membershipsLoaded, memberships, activeGroupId, pendingInviteCode]);

  // 3. Subscribe to active group header, members, own wishlist, and own secret assignment
  useEffect(() => {
    if (!authReady || !uid || !activeGroupId) {
      setGroup(null);
      setGroupLoaded(false);
      setMembers([]);
      setMembersLoaded(false);
      setMyWishlist([]);
      setMyAssignment(null);
      setRecipientWishlist([]);
      return;
    }

    setGroupLoaded(false);
    setMembersLoaded(false);
    setSyncError(null);

    const unsubGroup = subscribeGroup(
      activeGroupId,
      (g) => {
        setGroup(g);
        setGroupLoaded(true);
      },
      (err) => {
        setGroupLoaded(true);
        handleListenerError(err);
      }
    );
    const unsubMembers = subscribeMembers(
      activeGroupId,
      (m) => {
        setMembers(m);
        setMembersLoaded(true);
      },
      (err) => {
        setMembersLoaded(true);
        handleListenerError(err);
      }
    );
    const unsubMyWish = subscribeWishlist(
      activeGroupId,
      uid,
      setMyWishlist,
      handleListenerError
    );
    const unsubAssign = subscribeMyAssignment(
      activeGroupId,
      uid,
      setMyAssignment,
      handleListenerError
    );

    return () => {
      unsubGroup();
      unsubMembers();
      unsubMyWish();
      unsubAssign();
    };
  }, [authReady, uid, activeGroupId, retryKey, handleListenerError]);

  const assignedRecipientId = myAssignment?.recipientId ?? null;

  // 4. Subscribe to assigned recipient's live wishlist (only after draw!)
  useEffect(() => {
    if (!authReady || !uid || !activeGroupId || !assignedRecipientId) {
      setRecipientWishlist([]);
      return;
    }
    const unsub = subscribeWishlist(
      activeGroupId,
      assignedRecipientId,
      setRecipientWishlist,
      handleListenerError
    );
    return unsub;
  }, [authReady, uid, activeGroupId, assignedRecipientId, retryKey, handleListenerError]);

  const me = useMemo(
    () => (uid ? members.find((m) => m.uid === uid) ?? null : null),
    [members, uid]
  );

  const assignedRecipient = useMemo(
    () =>
      assignedRecipientId
        ? members.find((m) => m.uid === assignedRecipientId) ?? null
        : null,
    [members, assignedRecipientId]
  );

  const handleEnterGroup = useCallback((groupId: string) => {
    hasAutoOpenedRef.current = true;
    setSyncError(null);
    setActiveGroupId(groupId);
    setActiveTab('profilo');
    setPendingInviteCode(null);
    const url = new URL(window.location.href);
    url.searchParams.set('group', groupId);
    window.history.replaceState({}, '', url.toString());
  }, []);

  const handleBackToGroups = useCallback(() => {
    hasAutoOpenedRef.current = true;
    setSyncError(null);
    setActiveGroupId(null);
    setPendingInviteCode(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('group');
    window.history.replaceState({}, '', url.toString());
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      notify('Disconnessione effettuata.', 'info');
    } catch {
      notify('Errore durante la disconnessione.', 'error');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6">
        <p className="font-display text-xl text-[#1B4332]">Caricamento Babbo Segreto...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen pendingInviteCode={pendingInviteCode} />;
  }

  const isOwner = Boolean(group && user.uid === group.ownerId);
  const inGroup = Boolean(activeGroupId && group && me);
  const groupFinishedLoading = groupLoaded && membersLoaded;

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#1C2520] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="md:sticky md:top-0 z-30 bg-[#FDFBF7]/92 md:backdrop-blur-md border-b border-[#E7DFD1]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={inGroup ? () => setActiveTab('profilo') : handleBackToGroups}
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Babbo Segreto
          </button>

          {inGroup ? (
            <nav
              aria-label="Navigazione principale"
              className="hidden md:flex items-center gap-7 text-sm font-medium"
            >
              <button
                type="button"
                onClick={() => setActiveTab('profilo')}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'profilo'
                    ? 'border-[#D9383A] text-[#1B4332] font-semibold'
                    : 'border-transparent text-[#5A645E] hover:text-[#1C2520]'
                }`}
              >
                Il mio profilo
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('partecipanti')}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'partecipanti'
                    ? 'border-[#D9383A] text-[#1B4332] font-semibold'
                    : 'border-transparent text-[#5A645E] hover:text-[#1C2520]'
                }`}
              >
                Partecipanti
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setActiveTab('gestisci')}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'gestisci'
                      ? 'border-[#D9383A] text-[#1B4332] font-semibold'
                      : 'border-transparent text-[#5A645E] hover:text-[#1C2520]'
                  }`}
                >
                  Gestisci
                </button>
              )}
              <button
                type="button"
                onClick={handleBackToGroups}
                className="py-1.5 border-b-2 border-transparent text-[#5A645E] hover:text-[#1C2520] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                I miei gruppi
              </button>
            </nav>
          ) : (
            <div className="hidden md:block" />
          )}

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#E7DFD1] bg-white hover:bg-[#F5F0E6] text-[#1C2520] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[#5A645E]" />
              Esci
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-28 md:pb-14">
        {syncError && (
          <div
            role="alert"
            className="max-w-3xl mx-auto mb-6 p-4 rounded-2xl bg-[#FFF5F5] border border-[#D9383A]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#9B1C1E]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#D9383A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Problema di sincronizzazione</p>
                <p className="text-xs mt-0.5 break-words">{syncError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSyncError(null);
                setRetryKey((k) => k + 1);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-[#D9383A] hover:bg-[#BF2C2E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Riprova
            </button>
          </div>
        )}

        {!activeGroupId ? (
          <GroupsHomeView
            user={user}
            memberships={memberships}
            membershipsLoaded={membershipsLoaded}
            initialInviteCode={pendingInviteCode}
            onEnterGroup={handleEnterGroup}
            onClearInviteCode={() => setPendingInviteCode(null)}
            onNotify={notify}
          />
        ) : !group || !me ? (
          <div className="max-w-md mx-auto bg-white border border-[#E7DFD1] rounded-3xl p-8 text-center space-y-4">
            {groupFinishedLoading ? (
              <>
                <p className="font-display text-xl text-[#1B4332]">
                  {!group ? 'Gruppo non trovato' : 'Non risulti iscritto a questo gruppo'}
                </p>
                <p className="text-sm text-[#5A645E]">
                  {!group
                    ? 'Il gruppo potrebbe essere stato eliminato o il codice non è valido.'
                    : 'Usa il link invito o il codice per creare il tuo profilo in questo gruppo.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {group && !me && (
                    <button
                      type="button"
                      onClick={() => {
                        const code = activeGroupId;
                        setActiveGroupId(null);
                        setPendingInviteCode(code);
                      }}
                      className="min-h-[44px] px-4 rounded-xl bg-[#D9383A] hover:bg-[#BF2C2E] text-white text-sm font-semibold cursor-pointer"
                    >
                      Unisciti al gruppo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleBackToGroups}
                    className="min-h-[44px] px-4 rounded-xl border border-[#E7DFD1] text-sm font-semibold text-[#5A645E] hover:bg-[#F5F0E6] cursor-pointer"
                  >
                    Torna ai miei gruppi
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="font-display text-xl text-[#1B4332]">Apertura del gruppo...</p>
                <button
                  type="button"
                  onClick={handleBackToGroups}
                  className="min-h-[44px] px-4 rounded-xl border border-[#E7DFD1] text-sm font-semibold text-[#5A645E] hover:bg-[#F5F0E6] cursor-pointer"
                >
                  Torna ai miei gruppi
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            {activeTab === 'profilo' && (
              <MyProfileView
                group={group}
                me={me}
                myWishlist={myWishlist}
                assignedRecipient={assignedRecipient}
                recipientWishlist={recipientWishlist}
                membersCount={members.length}
                isOwner={isOwner}
                onGoToOrganizer={() => setActiveTab('gestisci')}
                onNotify={notify}
              />
            )}

            {activeTab === 'partecipanti' && (
              <GroupMembersView
                group={group}
                members={members}
                myUid={user.uid}
                onNotify={notify}
              />
            )}

            {activeTab === 'gestisci' && isOwner && (
              <OrganizerView
                group={group}
                members={members}
                ownerUid={user.uid}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar when inside a group */}
      {inGroup && (
        <nav
          aria-label="Navigazione mobile"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E7DFD1] pb-safe"
        >
          <div
            className={`grid h-16 items-center ${isOwner ? 'grid-cols-4' : 'grid-cols-3'}`}
          >
            <button
              type="button"
              onClick={() => setActiveTab('profilo')}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'profilo' ? 'text-[#D9383A]' : 'text-[#5A645E]'
              }`}
            >
              <UserIcon className="w-5 h-5" strokeWidth={activeTab === 'profilo' ? 2.25 : 1.8} />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                Profilo
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('partecipanti')}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'partecipanti' ? 'text-[#D9383A]' : 'text-[#5A645E]'
              }`}
            >
              <Users className="w-5 h-5" strokeWidth={activeTab === 'partecipanti' ? 2.25 : 1.8} />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                Partecipanti
              </span>
            </button>

            {isOwner && (
              <button
                type="button"
                onClick={() => setActiveTab('gestisci')}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
                  activeTab === 'gestisci' ? 'text-[#D9383A]' : 'text-[#5A645E]'
                }`}
              >
                <Settings className="w-5 h-5" strokeWidth={activeTab === 'gestisci' ? 2.25 : 1.8} />
                <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                  Gestisci
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleBackToGroups}
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 text-[#5A645E] cursor-pointer"
            >
              <FolderKanban className="w-5 h-5" strokeWidth={1.8} />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                Gruppi
              </span>
            </button>
          </div>
        </nav>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
