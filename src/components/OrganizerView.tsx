import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  Calendar,
  Check,
  Clock,
  Coins,
  Copy,
  Gift,
  MapPin,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';
import { GroupDoc, MemberDoc } from '../types';
import {
  buildGroupInviteUrl,
  buildGroupWhatsAppUrl,
  runSecretDraw,
  toggleMemberExclusion,
  updateGroupDetails,
} from '../services/groupsService';
import { copyTextToClipboard } from '../utils/codec';
import { fireDrawConfetti } from '../utils/confetti';

interface OrganizerViewProps {
  group: GroupDoc;
  members: MemberDoc[];
  ownerUid: string;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function OrganizerView({
  group,
  members,
  ownerUid,
  onNotify,
}: OrganizerViewProps) {
  const [name, setName] = useState(group.name);
  const [budget, setBudget] = useState(group.budget);
  const [date, setDate] = useState(group.date);
  const [time, setTime] = useState(group.time);
  const [location, setLocation] = useState(group.location);
  const [notes, setNotes] = useState(group.notes);
  const [savingDetails, setSavingDetails] = useState(false);

  const [reciprocal, setReciprocal] = useState(true);
  const [drawing, setDrawing] = useState(false);
  const [confirmRedraw, setConfirmRedraw] = useState(false);
  const [drawError, setDrawError] = useState<{ error: string; suggestion?: string } | null>(null);

  useEffect(() => {
    setName(group.name);
    setBudget(group.budget);
    setDate(group.date);
    setTime(group.time);
    setLocation(group.location);
    setNotes(group.notes);
  }, [group.name, group.budget, group.date, group.time, group.location, group.notes]);

  const inviteUrl = buildGroupInviteUrl(group.id);
  const whatsappUrl = buildGroupWhatsAppUrl(group.name, inviteUrl);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingDetails(true);
    try {
      await updateGroupDetails(group.id, ownerUid, {
        name: name.trim(),
        budget,
        date,
        time,
        location,
        notes,
      });
      onNotify('Dettagli del gruppo salvati!', 'success');
    } catch (err) {
      console.error('Update group details error:', err);
      onNotify('Impossibile salvare i dettagli del gruppo. Riprova.', 'error');
    } finally {
      setSavingDetails(false);
    }
  };

  const handleRunDraw = async () => {
    setDrawing(true);
    setDrawError(null);
    try {
      const result = await runSecretDraw(group.id, members);
      if (!result.success) {
        setDrawError({
          error: result.error || 'Impossibile completare l’estrazione.',
          suggestion: result.suggestion,
        });
        onNotify('Impossibile estrarre con le esclusioni attuali.', 'error');
        return;
      }
      setConfirmRedraw(false);
      fireDrawConfetti();
      onNotify(
        'Estrazione completata! Ogni partecipante ora può vedere il proprio abbinamento nel suo profilo.',
        'success'
      );
    } catch (err) {
      console.error('Run draw error:', err);
      const msg = 'Errore durante il salvataggio dell’estrazione. Riprova tra un attimo.';
      setDrawError({ error: msg });
      onNotify(msg, 'error');
    } finally {
      setDrawing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#1B4332]">
          Gestisci gruppo
        </h1>
        <p className="text-sm text-[#5A645E] mt-1">
          Invita i partecipanti, imposta eventuali esclusioni e avvia l’estrazione casuale.
        </p>
      </div>

      {/* 1. Invite & Draw Action Card */}
      <section className="bg-white border border-[#E7DFD1] rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E7DFD1]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1B4332]">
              Invita i partecipanti
            </h2>
            <p className="text-xs text-[#5A645E] mt-0.5 tabular-nums">
              Codice gruppo: <strong className="text-[#1C2520]">{group.id}</strong> · {members.length}{' '}
              {members.length === 1 ? 'iscritto' : 'iscritti'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Invia su WhatsApp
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
              className="min-h-[44px] px-4 rounded-xl bg-[#FDFBF7] hover:bg-[#F5F0E6] border border-[#E7DFD1] text-[#1C2520] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Copy className="w-4 h-4 text-[#967512]" />
              Copia link
            </button>
          </div>
        </div>

        {/* Draw trigger */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1B4332]">
                Estrazione casuale
              </h2>
              <p className="text-xs text-[#5A645E] mt-0.5">
                {group.status === 'drawn'
                  ? 'Estrazione già attiva: ogni partecipante vede solo a chi farà il regalo.'
                  : members.length < 2
                  ? 'Attendi che almeno 2 persone entrino nel gruppo prima di estrarre.'
                  : 'Ogni partecipante riceverà in segreto un destinatario casuale nel proprio profilo.'}
              </p>
            </div>

            {group.status === 'drawn' ? (
              <button
                type="button"
                disabled={drawing || members.length < 2}
                onClick={() => setConfirmRedraw(true)}
                className="min-h-[46px] px-5 rounded-xl border border-[#E7DFD1] bg-[#FDFBF7] hover:bg-[#F5F0E6] text-[#1C2520] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Ripeti estrazione
              </button>
            ) : (
              <button
                type="button"
                disabled={drawing || members.length < 2}
                onClick={handleRunDraw}
                className="min-h-[48px] px-6 rounded-xl bg-[#D9383A] hover:bg-[#BF2C2E] disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                {drawing ? 'Estrazione...' : 'Avvia estrazione'}
              </button>
            )}
          </div>

          {confirmRedraw && (
            <div className="p-4 rounded-2xl bg-[#F5F0E6] border border-[#D4AF37]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#1C2520]">
                Vuoi davvero rimescolare gli abbinamenti? Tutti riceveranno un nuovo nome segreto.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={drawing}
                  onClick={handleRunDraw}
                  className="min-h-[40px] px-4 rounded-xl bg-[#D9383A] text-white text-xs font-semibold cursor-pointer"
                >
                  {drawing ? 'Estraggo...' : 'Conferma'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRedraw(false)}
                  className="min-h-[40px] px-4 rounded-xl bg-white border border-[#E7DFD1] text-xs font-medium text-[#1C2520] cursor-pointer"
                >
                  Annulla
                </button>
              </div>
            </div>
          )}

          {drawError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-[#FFF5F5] border border-[#D9383A]/30 flex items-start gap-3 text-sm text-[#9B1C1E]"
            >
              <AlertTriangle className="w-5 h-5 text-[#D9383A] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">{drawError.error}</p>
                {drawError.suggestion && <p className="text-xs">{drawError.suggestion}</p>}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Optional Exclusions (only shown when >= 3 members) */}
      {members.length >= 3 && (
        <section className="bg-white border border-[#E7DFD1] rounded-3xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1B4332]">
                Esclusioni (opzionale)
              </h2>
              <p className="text-xs text-[#5A645E] mt-0.5">
                Impedisci a coppie o familiari di pescarsi a vicenda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReciprocal((v) => !v)}
              className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto ${
                reciprocal
                  ? 'bg-[#1B4332] border-[#1B4332] text-white'
                  : 'bg-[#FDFBF7] border-[#E7DFD1] text-[#5A645E]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {reciprocal ? 'Reciproche (A ↔ B)' : 'Singola direzione'}
            </button>
          </div>

          <div className="divide-y divide-[#E7DFD1]">
            {members.map((giver) => {
              const others = members.filter((m) => m.uid !== giver.uid);
              return (
                <div key={giver.uid} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
                  <p className="text-sm font-semibold text-[#1C2520]">
                    {giver.displayName}{' '}
                    <span className="font-normal text-xs text-[#5A645E]">non deve pescare:</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {others.map((target) => {
                      const excluded = giver.exclusions.includes(target.uid);
                      return (
                        <button
                          key={target.uid}
                          type="button"
                          onClick={async () => {
                            try {
                              await toggleMemberExclusion(group.id, giver, target, reciprocal);
                            } catch (err) {
                              console.error('Toggle exclusion error:', err);
                              onNotify('Impossibile aggiornare l’esclusione. Riprova.', 'error');
                            }
                          }}
                          className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            excluded
                              ? 'bg-[#D9383A] border-[#D9383A] text-white'
                              : 'bg-[#FDFBF7] border-[#E7DFD1] text-[#1C2520] hover:bg-[#F5F0E6]'
                          }`}
                        >
                          {excluded && <Ban className="w-3.5 h-3.5" />}
                          {target.displayName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Event Details Form */}
      <form
        onSubmit={handleSaveDetails}
        className="bg-white border border-[#E7DFD1] rounded-3xl p-6 space-y-4"
      >
        <h2 className="font-display text-xl font-semibold text-[#1B4332]">
          Dettagli dello scambio
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="org-name" className="block text-xs font-semibold text-[#1C2520]">
              Nome evento
            </label>
            <input
              id="org-name"
              type="text"
              maxLength={100}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:bg-white focus:border-[#1B4332]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="org-date" className="flex items-center gap-1.5 text-xs font-semibold text-[#1C2520]">
              <Calendar className="w-3.5 h-3.5 text-[#1B4332]" />
              Data
            </label>
            <input
              id="org-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:bg-white focus:border-[#1B4332]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="org-time" className="flex items-center gap-1.5 text-xs font-semibold text-[#1C2520]">
              <Clock className="w-3.5 h-3.5 text-[#1B4332]" />
              Ora
            </label>
            <input
              id="org-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:bg-white focus:border-[#1B4332]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="org-place" className="flex items-center gap-1.5 text-xs font-semibold text-[#1C2520]">
              <MapPin className="w-3.5 h-3.5 text-[#D9383A]" />
              Luogo
            </label>
            <input
              id="org-place"
              type="text"
              maxLength={120}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:bg-white focus:border-[#1B4332]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="org-budget" className="flex items-center gap-1.5 text-xs font-semibold text-[#1C2520]">
              <Coins className="w-3.5 h-3.5 text-[#967512]" />
              Budget massimo
            </label>
            <input
              id="org-budget"
              type="text"
              maxLength={40}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:bg-white focus:border-[#1B4332]"
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="org-notes" className="block text-xs font-semibold text-[#1C2520]">
              Regole / note
            </label>
            <textarea
              id="org-notes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Es. Incarto creativo obbligatorio!"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E7DFD1] text-sm text-[#1C2520] focus:outline-none focus:bg-white focus:border-[#1B4332] resize-y"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingDetails}
          className="min-h-[46px] px-6 rounded-xl bg-[#1B4332] hover:bg-[#143326] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          {savingDetails ? 'Salvataggio...' : 'Salva dettagli'}
        </button>
      </form>
    </div>
  );
}
