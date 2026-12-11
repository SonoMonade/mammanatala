import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Gift,
  Link2,
  ListChecks,
  MessageCircle,
  Pencil,
  Plus,
  Ruler,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AvatarId, GroupDoc, MemberDoc, WishlistItemDoc } from '../types';
import {
  addWishlistItem,
  buildGroupInviteUrl,
  buildGroupWhatsAppUrl,
  deleteWishlistItem,
  markMyRevealDone,
  updateMyProfile,
} from '../services/groupsService';
import {
  copyTextToClipboard,
  formatItalianDate,
  getSafeExternalUrl,
} from '../utils/codec';
import { fireRevealConfetti } from '../utils/confetti';
import { AVATAR_OPTIONS, FestiveAvatar } from './FestiveAvatars';

interface MyProfileViewProps {
  group: GroupDoc;
  me: MemberDoc;
  myWishlist: WishlistItemDoc[];
  assignedRecipient: MemberDoc | null;
  recipientWishlist: WishlistItemDoc[];
  membersCount: number;
  isOwner: boolean;
  onGoToOrganizer: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function MyProfileView({
  group,
  me,
  myWishlist,
  assignedRecipient,
  recipientWishlist,
  membersCount,
  isOwner,
  onGoToOrganizer,
  onNotify,
}: MyProfileViewProps) {
  // Own wishlist drawer/expansion state (open by default if empty, clean toggle)
  const [wishlistOpen, setWishlistOpen] = useState(myWishlist.length === 0);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [url, setUrl] = useState('');
  const [savingItem, setSavingItem] = useState(false);

  // Edit profile (name, avatar, sizes, avoid)
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState(me.displayName);
  const [editAvatar, setEditAvatar] = useState<AvatarId>(me.avatarId);
  const [editSizes, setEditSizes] = useState(me.sizesOrPrefs);
  const [editAvoid, setEditAvoid] = useState(me.avoid);
  const [savingProfile, setSavingProfile] = useState(false);

  // Recipient profile modal ("Scopri la lista di Santiago")
  const [recipientModalOpen, setRecipientModalOpen] = useState(false);
  const [revealingNow, setRevealingNow] = useState(false);

  useEffect(() => {
    setEditName(me.displayName);
    setEditAvatar(me.avatarId);
    setEditSizes(me.sizesOrPrefs);
    setEditAvoid(me.avoid);
  }, [me.displayName, me.avatarId, me.sizesOrPrefs, me.avoid]);

  const handleAddWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSavingItem(true);
    try {
      await addWishlistItem(group.id, me.uid, myWishlist.length, {
        title: title.trim(),
        detail: detail.trim(),
        url: url.trim(),
      });
      setTitle('');
      setDetail('');
      setUrl('');
      onNotify('Desiderio aggiunto alla tua lista!', 'success');
    } catch (err) {
      console.error('Add wishlist item error:', err);
      onNotify('Impossibile salvare il desiderio. Riprova.', 'error');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteWish = async (itemId: string) => {
    try {
      await deleteWishlistItem(group.id, me.uid, itemId, myWishlist.length);
      onNotify('Desiderio rimosso.', 'info');
    } catch (err) {
      console.error('Delete wishlist item error:', err);
      onNotify('Impossibile rimuovere il desiderio. Riprova.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setSavingProfile(true);
    try {
      await updateMyProfile(group.id, me.uid, {
        displayName: editName.trim(),
        avatarId: editAvatar,
        sizesOrPrefs: editSizes,
        avoid: editAvoid,
      });
      setEditingProfile(false);
      onNotify('Profilo aggiornato!', 'success');
    } catch (err) {
      console.error('Save profile error:', err);
      onNotify('Impossibile aggiornare il profilo. Riprova.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUnwrapSecret = async () => {
    setRevealingNow(true);
    try {
      await markMyRevealDone(group.id, me.uid);
      fireRevealConfetti();
    } catch (err) {
      console.error('Mark reveal done error:', err);
      onNotify('Errore durante l’apertura del regalo segreto. Riprova.', 'error');
    } finally {
      setRevealingNow(false);
    }
  };

  const inviteUrl = buildGroupInviteUrl(group.id);
  const whatsappUrl = buildGroupWhatsAppUrl(group.name, inviteUrl);
  const formattedDate = formatItalianDate(group.date);

  const eventSummaryParts = [
    group.name,
    group.budget ? `Budget ${group.budget}` : '',
    formattedDate ? (group.time ? `${formattedDate}, ${group.time}` : formattedDate) : '',
    group.location,
  ].filter(Boolean);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* TOP PROFILE HEADER — Directly mirroring the user's hand-drawn sketch */}
      <section className="bg-white border border-[#E7DFD1] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E7DFD1]">
          <div className="flex items-center gap-4 min-w-0">
            <FestiveAvatar avatarId={me.avatarId} size={60} className="shrink-0" />
            <div className="min-w-0">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B4332] truncate leading-tight">
                {me.displayName}
              </h1>
              <p className="text-xs sm:text-sm text-[#5A645E] mt-1 truncate">
                {eventSummaryParts.join(' · ')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingProfile((v) => !v)}
            aria-label="Modifica profilo"
            className="min-h-[44px] px-3.5 rounded-xl border border-[#E7DFD1] bg-[#FDFBF7] hover:bg-[#F5F0E6] text-xs font-semibold text-[#1B4332] inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Modifica</span>
          </button>
        </div>

        {/* Inline Edit Profile Drawer */}
        <AnimatePresence initial={false}>
          {editingProfile && (
            <motion.form
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleSaveProfile}
              className="p-5 rounded-2xl bg-[#F5F0E6] border border-[#E7DFD1] space-y-4"
            >
              <div className="space-y-1.5">
                <label htmlFor="my-name-edit" className="block text-xs font-semibold text-[#1C2520]">
                  Il tuo nome
                </label>
                <input
                  id="my-name-edit"
                  type="text"
                  maxLength={60}
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:border-[#1B4332]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#1C2520]">Avatar</span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {AVATAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditAvatar(opt.id)}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
                        editAvatar === opt.id
                          ? 'bg-white border-[#D9383A] ring-2 ring-[#D9383A]/20'
                          : 'bg-white/60 border-[#E7DFD1]'
                      }`}
                    >
                      <FestiveAvatar avatarId={opt.id} size={36} />
                      <span className="text-[11px] font-medium text-[#1C2520]">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="my-sizes-edit" className="block text-xs font-semibold text-[#1C2520]">
                    Taglie e preferenze
                  </label>
                  <input
                    id="my-sizes-edit"
                    type="text"
                    maxLength={300}
                    value={editSizes}
                    onChange={(e) => setEditSizes(e.target.value)}
                    placeholder="Es. Maglia M, colori caldi"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="my-avoid-edit" className="block text-xs font-semibold text-[#1C2520]">
                    Cosa preferisco evitare
                  </label>
                  <input
                    id="my-avoid-edit"
                    type="text"
                    maxLength={300}
                    value={editAvoid}
                    onChange={(e) => setEditAvoid(e.target.value)}
                    placeholder="Es. Profumi forti"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[44px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {savingProfile ? 'Salvo...' : 'Salva profilo'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white border border-[#E7DFD1] text-sm font-medium text-[#5A645E] cursor-pointer"
                >
                  Annulla
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* BOX 1 FROM SKETCH: "LISTA DESIDERI + LINK" */}
        <div className="rounded-2xl border-2 border-[#1B4332]/20 bg-[#FDFBF7] overflow-hidden">
          <button
            type="button"
            onClick={() => setWishlistOpen((v) => !v)}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F5F0E6]/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#1B4332] text-[#F4E4B7] flex items-center justify-center shrink-0">
                <ListChecks className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold text-[#1B4332]">
                  La mia lista desideri + link
                </h2>
                <p className="text-xs text-[#5A645E] mt-0.5 tabular-nums">
                  {myWishlist.length === 0
                    ? 'Scrivi cosa ti piacerebbe ricevere così chi ti pesca non sbaglia regalo'
                    : `${myWishlist.length} ${
                        myWishlist.length === 1 ? 'desiderio inserito' : 'desideri inseriti'
                      } · Tocca per modificare`}
                </p>
              </div>
            </div>
            <span className="text-[#1B4332] shrink-0">
              {wishlistOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {wishlistOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="px-5 pb-5 space-y-4 border-t border-[#E7DFD1]"
              >
                {/* Existing items */}
                {myWishlist.length > 0 && (
                  <ul className="divide-y divide-[#E7DFD1] bg-white rounded-xl border border-[#E7DFD1] mt-4 overflow-hidden">
                    {myWishlist.map((item, idx) => {
                      const safeUrl = getSafeExternalUrl(item.url);
                      return (
                        <li key={item.id} className="p-3.5 flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xs font-semibold text-[#967512] tabular-nums">
                                {String(idx + 1).padStart(2, '0')}.
                              </span>
                              <span className="text-[15px] font-semibold text-[#1C2520]">
                                {item.title}
                              </span>
                            </div>
                            {item.detail && (
                              <p className="text-xs text-[#5A645E] pl-6">{item.detail}</p>
                            )}
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:text-[#D9383A] pl-6 pt-0.5"
                              >
                                Apri link
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteWish(item.id)}
                            aria-label={`Rimuovi ${item.title}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5A645E] hover:bg-[#FFF5F5] hover:text-[#D9383A] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* Add new wish + link form */}
                <form onSubmit={handleAddWish} className="space-y-3 pt-2">
                  <input
                    type="text"
                    maxLength={120}
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Aggiungi un desiderio (es. Tazza in ceramica, libro...)"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#E7DFD1] text-sm text-[#1C2520] placeholder:text-[#8A928D] focus:outline-none focus:border-[#1B4332]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="relative">
                      <Link2 className="w-4 h-4 text-[#8A928D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        maxLength={500}
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="Link (opzionale, es. https://...)"
                        className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-white border border-[#E7DFD1] text-sm text-[#1C2520] placeholder:text-[#8A928D] focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      value={detail}
                      onChange={(e) => setDetail(e.target.value)}
                      placeholder="Taglia, colore o nota (opzionale)"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#E7DFD1] text-sm text-[#1C2520] placeholder:text-[#8A928D] focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingItem}
                    className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#143326] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {savingItem ? 'Salvataggio...' : 'Aggiungi desiderio'}
                  </button>
                </form>

                {/* Quick display of sizes/avoid if set */}
                {(me.sizesOrPrefs || me.avoid) && (
                  <div className="pt-2 border-t border-[#E7DFD1] text-xs text-[#5A645E] flex flex-wrap gap-x-4 gap-y-1">
                    {me.sizesOrPrefs && (
                      <span>
                        <strong className="text-[#1C2520]">Taglie/Note:</strong> {me.sizesOrPrefs}
                      </span>
                    )}
                    {me.avoid && (
                      <span>
                        <strong className="text-[#9B1C1E]">Da evitare:</strong> {me.avoid}
                      </span>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* SECTION 2 FROM SKETCH: "REGALO A -> SANTIAGO -> (SCOPRI LA LISTA DI SANTIAGO)" */}
        <div className="pt-4 text-center space-y-5">
          {group.status !== 'drawn' || !assignedRecipient ? (
            <div className="rounded-3xl bg-[#F5F0E6] border border-[#E7DFD1] p-7 sm:p-8 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#1B4332] flex items-center justify-center mx-auto border border-[#E7DFD1]">
                <Gift className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#967512] tracking-wide">
                  Regalo a...
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#1B4332]">
                  Estrazione in attesa
                </h2>
                <p className="text-sm text-[#5A645E] max-w-md mx-auto leading-relaxed">
                  {isOwner
                    ? `Ci sono attualmente ${membersCount} ${
                        membersCount === 1 ? 'partecipante' : 'partecipanti'
                      }. Invita tutti gli amici e poi avvia l’estrazione casuale!`
                    : 'Appena tutti avranno scritto la propria lista e l’organizzatore avvierà l’estrazione, qui comparirà in segreto a chi dovrai fare il regalo.'}
                </p>
              </div>

              {isOwner && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Invita su WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(inviteUrl);
                      onNotify(
                        ok ? 'Link invito copiato!' : 'Impossibile copiare il link.',
                        ok ? 'success' : 'error'
                      );
                    }}
                    className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-white hover:bg-[#FDFBF7] border border-[#E7DFD1] text-[#1C2520] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Copy className="w-4 h-4 text-[#967512]" />
                    Copia link invito
                  </button>
                  {membersCount >= 2 && (
                    <button
                      type="button"
                      onClick={onGoToOrganizer}
                      className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-[#D9383A] hover:bg-[#BF2C2E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Vai all’estrazione
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : !me.hasRevealed ? (
            /* First-time interactive reveal tap */
            <div className="rounded-3xl bg-[#1B4332] text-[#FDFBF7] p-8 sm:p-10 space-y-5 border border-[#D4AF37]/40 shadow-sm">
              <p className="text-sm font-medium text-[#F4E4B7]">
                L’estrazione è pronta!
              </p>
              <h2 className="font-display text-3xl font-semibold text-white text-balance">
                Scopri a chi dovrai fare il regalo
              </h2>
              <p className="text-sm text-[#FDFBF7]/80 max-w-sm mx-auto">
                Assicurati di essere da solo davanti allo schermo e tocca il pacco per aprirlo.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  disabled={revealingNow}
                  onClick={handleUnwrapSecret}
                  className="min-h-[54px] px-8 rounded-2xl bg-[#D9383A] hover:bg-[#BF2C2E] text-white font-semibold text-base inline-flex items-center justify-center gap-2.5 shadow-md transition-transform active:scale-[0.98] cursor-pointer"
                >
                  <Gift className="w-5 h-5" />
                  Scarta e scopri il nome
                </button>
              </div>
            </div>
          ) : (
            /* Revealed state — Directly matching the notebook sketch! */
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-3xl bg-[#1B4332] text-[#FDFBF7] p-8 sm:p-10 space-y-5 border border-[#D4AF37]/45 shadow-md"
            >
              <p className="text-sm font-medium text-[#F4E4B7] tracking-wide">
                Regalo a
              </p>

              <div className="flex flex-col items-center gap-3">
                <FestiveAvatar avatarId={assignedRecipient.avatarId} size={76} />
                <h2 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight">
                  {assignedRecipient.displayName}
                </h2>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setRecipientModalOpen(true)}
                  className="w-full sm:w-auto min-h-[52px] px-8 rounded-2xl bg-[#D9383A] hover:bg-[#BF2C2E] text-white font-semibold text-base inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Gift className="w-5 h-5" />
                  Scopri la lista di {assignedRecipient.displayName}
                </button>
              </div>

              <p className="text-xs text-[#FDFBF7]/75 tabular-nums">
                {recipientWishlist.length === 0
                  ? `${assignedRecipient.displayName} non ha ancora aggiunto desideri — si aggiorna in tempo reale`
                  : `${recipientWishlist.length} ${
                      recipientWishlist.length === 1 ? 'desiderio nella lista' : 'desideri nella lista'
                    } · Si aggiorna in tempo reale`}
              </p>
            </motion.div>
          )}
        </div>
      </section>

      {/* RECIPIENT LIVE PROFILE MODAL ("La lista di Santiago") */}
      <AnimatePresence>
        {recipientModalOpen && assignedRecipient && (
          <div
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recipient-profile-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setRecipientModalOpen(false)}
              className="fixed inset-0 bg-[#1C2520]/55 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full md:max-w-xl bg-[#FDFBF7] rounded-t-3xl md:rounded-3xl border border-[#E7DFD1] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="md:hidden w-10 h-1.5 bg-[#D5CCBC] rounded-full mx-auto mt-3" />

              <div className="px-6 py-5 bg-[#1B4332] text-[#FDFBF7] flex items-center justify-between gap-4 border-b-2 border-[#D4AF37]">
                <div className="flex items-center gap-3.5 min-w-0">
                  <FestiveAvatar avatarId={assignedRecipient.avatarId} size={52} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F4E4B7]">
                      Profilo segreto · Devi fare il regalo a
                    </p>
                    <h3
                      id="recipient-profile-title"
                      className="font-display text-2xl sm:text-3xl font-semibold text-white truncate"
                    >
                      {assignedRecipient.displayName}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRecipientModalOpen(false)}
                  aria-label="Chiudi profilo"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#FDFBF7]/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-xl font-semibold text-[#1B4332]">
                      Lista dei desideri
                    </h4>
                    {group.budget && (
                      <span className="text-xs font-semibold text-[#967512] tabular-nums">
                        Budget massimo: {group.budget}
                      </span>
                    )}
                  </div>

                  {recipientWishlist.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-dashed border-[#D5CCBC] p-6 text-center text-sm text-[#5A645E]">
                      {assignedRecipient.displayName} non ha ancora scritto la sua lista dei desideri. Appena la compilerà, la vedrai apparire qui in automatico!
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#E7DFD1] bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
                      {recipientWishlist.map((item, idx) => {
                        const safeUrl = getSafeExternalUrl(item.url);
                        return (
                          <li key={item.id} className="p-4 space-y-1.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span className="text-xs font-semibold text-[#967512] tabular-nums shrink-0">
                                  {String(idx + 1).padStart(2, '0')}.
                                </span>
                                <span className="text-[15px] font-semibold text-[#1C2520]">
                                  {item.title}
                                </span>
                              </div>
                              {safeUrl && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[36px] px-3 rounded-lg bg-[#F5F0E6] hover:bg-[#EAE3D4] text-xs font-semibold text-[#1B4332] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                                >
                                  Vedi link
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                            {item.detail && (
                              <p className="text-xs text-[#5A645E] pl-6 leading-relaxed">
                                {item.detail}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {(assignedRecipient.sizesOrPrefs || assignedRecipient.avoid) && (
                  <div className="space-y-2.5">
                    {assignedRecipient.sizesOrPrefs && (
                      <div className="flex items-start gap-2.5 bg-white rounded-2xl p-4 border border-[#E7DFD1]">
                        <Ruler className="w-4 h-4 text-[#1B4332] mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-[#1B4332]">
                            Taglie e preferenze
                          </p>
                          <p className="text-sm text-[#1C2520] mt-0.5">
                            {assignedRecipient.sizesOrPrefs}
                          </p>
                        </div>
                      </div>
                    )}

                    {assignedRecipient.avoid && (
                      <div className="flex items-start gap-2.5 bg-[#FFF5F5] rounded-2xl p-4 border border-[#D9383A]/20">
                        <Ban className="w-4 h-4 text-[#D9383A] mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-[#9B1C1E]">
                            Meglio evitare
                          </p>
                          <p className="text-sm text-[#7F1D1D] mt-0.5">
                            {assignedRecipient.avoid}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {group.notes && (
                  <div className="rounded-2xl bg-[#F5F0E6] border border-[#E7DFD1] p-4 text-xs text-[#5A645E] leading-relaxed">
                    <strong className="text-[#1C2520]">Note del gruppo: </strong>
                    {group.notes}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
