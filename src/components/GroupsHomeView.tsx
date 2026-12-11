import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Coins,
  KeyRound,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { AvatarId, GroupDoc, MembershipDoc } from '../types';
import {
  checkIsAlreadyMember,
  createGroup,
  fetchGroupHeader,
  isValidGroupCode,
  joinGroup,
} from '../services/groupsService';
import { formatItalianDate } from '../utils/codec';
import { AVATAR_OPTIONS, FestiveAvatar } from './FestiveAvatars';

interface GroupsHomeViewProps {
  user: User;
  memberships: MembershipDoc[];
  membershipsLoaded: boolean;
  initialInviteCode: string | null;
  onEnterGroup: (groupId: string) => void;
  onClearInviteCode: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function GroupsHomeView({
  user,
  memberships,
  membershipsLoaded,
  initialInviteCode,
  onEnterGroup,
  onClearInviteCode,
  onNotify,
}: GroupsHomeViewProps) {
  const defaultName = (user.displayName || 'Partecipante').split(' ')[0].slice(0, 40);

  const [mode, setMode] = useState<'list' | 'create' | 'join'>(
    initialInviteCode ? 'join' : memberships.length > 0 ? 'list' : 'create'
  );
  const initializedModeRef = useRef(false);

  // Switch to saved groups list once memberships finish loading (if no invite code)
  useEffect(() => {
    if (!membershipsLoaded || initializedModeRef.current) return;
    initializedModeRef.current = true;
    if (!initialInviteCode && memberships.length > 0) {
      setMode('list');
    }
  }, [membershipsLoaded, memberships.length, initialInviteCode]);

  // Join state
  const [inviteInput, setInviteInput] = useState(initialInviteCode ?? '');
  const [previewGroup, setPreviewGroup] = useState<GroupDoc | null>(null);
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinDisplayName, setJoinDisplayName] = useState(defaultName);
  const [joinAvatar, setJoinAvatar] = useState<AvatarId>('reindeer');

  // Create group state
  const [groupName, setGroupName] = useState('Natale 2026');
  const [budget, setBudget] = useState('25 €');
  const [date, setDate] = useState('2026-12-24');
  const [time, setTime] = useState('20:30');
  const [location, setLocation] = useState('');
  const [ownerName, setOwnerName] = useState(defaultName);
  const [ownerAvatar, setOwnerAvatar] = useState<AvatarId>('santa');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Auto-load invite preview when arriving from a shared link (?group=...)
  useEffect(() => {
    if (!initialInviteCode) return;
    let active = true;
    setMode('join');
    setInviteInput(initialInviteCode);
    setJoinLoading(true);
    setJoinError(null);

    (async () => {
      try {
        const alreadyMember = await checkIsAlreadyMember(initialInviteCode, user.uid);
        if (!active) return;
        if (alreadyMember) {
          onEnterGroup(initialInviteCode);
          return;
        }
        const header = await fetchGroupHeader(initialInviteCode);
        if (!active) return;
        if (!header) {
          setJoinError('Codice invito non trovato. Controlla il link ricevuto.');
        } else {
          setPreviewGroup(header);
        }
      } catch (err) {
        console.error('Invite check error:', err);
        if (active) setJoinError('Impossibile verificare il codice invito. Riprova.');
      } finally {
        if (active) setJoinLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [initialInviteCode, user.uid, onEnterGroup]);

  const extractCodeFromInput = (raw: string): string => {
    const trimmed = raw.trim();
    try {
      const parsed = new URL(trimmed);
      const param = parsed.searchParams.get('group');
      if (param) return param.trim();
    } catch {
      // Not a URL, treat as raw code
    }
    return trimmed;
  };

  const handleLookupCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractCodeFromInput(inviteInput);
    if (!isValidGroupCode(code)) {
      setJoinError('Inserisci un codice gruppo valido (es. BS_7K4M2P) o incolla il link.');
      return;
    }

    setJoinLoading(true);
    setJoinError(null);
    try {
      const already = await checkIsAlreadyMember(code, user.uid);
      if (already) {
        onEnterGroup(code);
        return;
      }
      const header = await fetchGroupHeader(code);
      if (!header) {
        setJoinError('Nessun gruppo trovato con questo codice.');
        setPreviewGroup(null);
      } else {
        setPreviewGroup(header);
      }
    } catch (err) {
      console.error('Lookup group error:', err);
      setJoinError('Errore nel controllo del gruppo. Riprova.');
    } finally {
      setJoinLoading(false);
    }
  };

  const handleConfirmJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewGroup) return;
    if (!joinDisplayName.trim()) {
      setJoinError('Inserisci il nome con cui vuoi apparire nel gruppo.');
      return;
    }
    setJoinLoading(true);
    setJoinError(null);
    try {
      await joinGroup({
        groupId: previewGroup.id,
        groupName: previewGroup.name,
        uid: user.uid,
        displayName: joinDisplayName.trim(),
        avatarId: joinAvatar,
      });
      onNotify(`Sei entrato in "${previewGroup.name}"!`, 'success');
      onEnterGroup(previewGroup.id);
    } catch (err) {
      console.error('Join group error:', err);
      setJoinError('Non è stato possibile entrare nel gruppo. Riprova tra un attimo.');
      onNotify('Errore nell’ingresso al gruppo.', 'error');
    } finally {
      setJoinLoading(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !ownerName.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const newGroupId = await createGroup({
        ownerUid: user.uid,
        ownerDisplayName: ownerName.trim(),
        avatarId: ownerAvatar,
        name: groupName.trim(),
        budget,
        date,
        time,
        location,
        notes: '',
      });
      onNotify(`Gruppo "${groupName.trim()}" creato! Ora invita i partecipanti.`, 'success');
      onEnterGroup(newGroupId);
    } catch (err) {
      console.error('Create group error:', err);
      const msg = 'Impossibile creare il gruppo al momento. Verifica la connessione e riprova.';
      setCreateError(msg);
      onNotify(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Simple action switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B4332] text-balance">
            Ciao {defaultName}
          </h1>
          <p className="text-[15px] text-[#5A645E] mt-1">
            Entra in un gruppo tramite link invito oppure crea un nuovo Babbo Segreto.
          </p>
        </div>

        <div
          role="tablist"
          className="inline-flex items-center p-1 bg-[#F5F0E6] border border-[#E7DFD1] rounded-xl self-start sm:self-auto"
        >
          {memberships.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMode('list');
                onClearInviteCode();
              }}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'list'
                  ? 'bg-white text-[#1B4332] shadow-xs'
                  : 'text-[#5A645E] hover:text-[#1C2520]'
              }`}
            >
              I miei gruppi ({memberships.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('join')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'join'
                ? 'bg-white text-[#1B4332] shadow-xs'
                : 'text-[#5A645E] hover:text-[#1C2520]'
            }`}
          >
            Unisciti
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('create');
              onClearInviteCode();
            }}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'create'
                ? 'bg-white text-[#1B4332] shadow-xs'
                : 'text-[#5A645E] hover:text-[#1C2520]'
            }`}
          >
            Crea gruppo
          </button>
        </div>
      </div>

      {/* Mode 1: My Saved Groups */}
      {mode === 'list' && memberships.length > 0 && (
        <div className="space-y-3">
          {memberships.map((m) => (
            <button
              key={m.groupId}
              type="button"
              onClick={() => onEnterGroup(m.groupId)}
              className="w-full text-left bg-white border border-[#E7DFD1] hover:border-[#1B4332]/40 rounded-2xl p-5 flex items-center justify-between gap-4 transition-all hover:shadow-xs cursor-pointer"
            >
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold text-[#1B4332] truncate">
                  {m.groupName}
                </h2>
                <p className="text-xs text-[#5A645E] mt-1">
                  {m.role === 'owner' ? 'Organizzatore' : 'Partecipante'} · Codice {m.groupId}
                </p>
              </div>
              <span className="min-h-[44px] px-4 rounded-xl bg-[#1B4332] text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0">
                Apri
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Mode 2: Join Group */}
      {mode === 'join' && (
        <div className="bg-white border border-[#E7DFD1] rounded-3xl p-6 sm:p-8 space-y-6">
          {!previewGroup ? (
            <form onSubmit={handleLookupCode} className="space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-semibold text-[#1B4332]">
                  Unisciti a un Babbo Segreto
                </h2>
                <p className="text-sm text-[#5A645E]">
                  Incolla il link o inserisci il codice che ti ha mandato chi organizza.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={inviteInput}
                  onChange={(e) => {
                    setInviteInput(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  placeholder="Es. BS_7K4M2P oppure link invito"
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
                />
                <button
                  type="submit"
                  disabled={joinLoading}
                  className="min-h-[48px] px-6 rounded-xl bg-[#1B4332] hover:bg-[#143326] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  {joinLoading ? 'Cerco...' : 'Trova gruppo'}
                </button>
              </div>

              {joinError && (
                <p role="alert" className="text-sm font-medium text-[#D9383A]">
                  {joinError}
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={handleConfirmJoin} className="space-y-6">
              <div className="p-5 rounded-2xl bg-[#F5F0E6] border border-[#E7DFD1] space-y-2">
                <p className="text-xs font-semibold text-[#1B4332]">Gruppo trovato</p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B4332]">
                  {previewGroup.name}
                </h2>
                <p className="text-sm text-[#5A645E] flex flex-wrap items-center gap-x-3 gap-y-1">
                  {previewGroup.budget && <span>Budget {previewGroup.budget}</span>}
                  {previewGroup.date && <span>· {formatItalianDate(previewGroup.date)}</span>}
                  {previewGroup.time && <span>· ore {previewGroup.time}</span>}
                  {previewGroup.location && <span>· {previewGroup.location}</span>}
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="join-name" className="block text-sm font-semibold text-[#1C2520]">
                    Il tuo nome nel gruppo
                  </label>
                  <input
                    id="join-name"
                    type="text"
                    maxLength={60}
                    required
                    value={joinDisplayName}
                    onChange={(e) => setJoinDisplayName(e.target.value)}
                    placeholder="Es. Giulia"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-[#1C2520]">
                    Scegli il tuo avatar
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {AVATAR_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setJoinAvatar(opt.id)}
                        className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          joinAvatar === opt.id
                            ? 'bg-[#F5F0E6] border-[#D9383A] ring-2 ring-[#D9383A]/20'
                            : 'bg-white border-[#E7DFD1] hover:bg-[#FDFBF7]'
                        }`}
                      >
                        <FestiveAvatar avatarId={opt.id} size={44} />
                        <span className="text-xs font-medium text-[#1C2520]">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {joinError && (
                <p role="alert" className="text-sm font-medium text-[#D9383A]">
                  {joinError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="submit"
                  disabled={joinLoading}
                  className="flex-1 min-h-[50px] px-6 rounded-xl bg-[#D9383A] hover:bg-[#BF2C2E] disabled:opacity-60 text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Users className="w-5 h-5" />
                  {joinLoading ? 'Ingresso in corso...' : 'Entra e crea il mio profilo'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewGroup(null);
                    onClearInviteCode();
                  }}
                  className="min-h-[50px] px-5 rounded-xl bg-white border border-[#E7DFD1] text-sm font-semibold text-[#5A645E] hover:bg-[#F5F0E6] cursor-pointer"
                >
                  Cambia codice
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Mode 3: Create New Group */}
      {mode === 'create' && (
        <form
          onSubmit={handleCreateGroup}
          className="bg-white border border-[#E7DFD1] rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1B4332]">
              Crea un nuovo gruppo Babbo Segreto
            </h2>
            <p className="text-sm text-[#5A645E] mt-0.5">
              Poi condividerai un semplice link così ognuno potrà entrare e scrivere la propria lista dei desideri.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="create-group-name" className="block text-sm font-semibold text-[#1C2520]">
                Nome del gruppo
              </label>
              <input
                id="create-group-name"
                type="text"
                maxLength={100}
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Es. Natale in Famiglia 2026"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-date" className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2520]">
                <Calendar className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                Data
              </label>
              <input
                id="create-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-time" className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2520]">
                <Clock className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                Ora
              </label>
              <input
                id="create-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-place" className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2520]">
                <MapPin className="w-4 h-4 text-[#D9383A]" aria-hidden="true" />
                Luogo
              </label>
              <input
                id="create-place"
                type="text"
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Es. Casa di Giulia"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-budget" className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2520]">
                <Coins className="w-4 h-4 text-[#967512]" aria-hidden="true" />
                Budget massimo
              </label>
              <input
                id="create-budget"
                type="text"
                maxLength={40}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Es. 25 €"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
              />
            </div>

            <div className="sm:col-span-2 pt-2 border-t border-[#E7DFD1] space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="owner-display-name" className="block text-sm font-semibold text-[#1C2520]">
                  Il tuo nome nel gruppo
                </label>
                <input
                  id="owner-display-name"
                  type="text"
                  maxLength={60}
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Es. Giulia"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-[15px] focus:outline-none focus:bg-white focus:border-[#1B4332]"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-semibold text-[#1C2520]">
                  Il tuo avatar
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {AVATAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOwnerAvatar(opt.id)}
                      className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                        ownerAvatar === opt.id
                          ? 'bg-[#F5F0E6] border-[#D9383A] ring-2 ring-[#D9383A]/20'
                          : 'bg-white border-[#E7DFD1] hover:bg-[#FDFBF7]'
                      }`}
                    >
                      <FestiveAvatar avatarId={opt.id} size={44} />
                      <span className="text-xs font-medium text-[#1C2520]">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {createError && (
            <p role="alert" className="text-sm font-medium text-[#D9383A]">
              {createError}
            </p>
          )}

          <button
            type="submit"
            disabled={creating}
            className="w-full min-h-[52px] px-6 rounded-xl bg-[#D9383A] hover:bg-[#BF2C2E] disabled:opacity-60 text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            {creating ? 'Creazione in corso...' : 'Crea gruppo Babbo Segreto'}
          </button>
        </form>
      )}
    </div>
  );
}
