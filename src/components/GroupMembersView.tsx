import { Copy, Lock, MessageCircle } from 'lucide-react';
import { GroupDoc, MemberDoc } from '../types';
import { buildGroupInviteUrl, buildGroupWhatsAppUrl } from '../services/groupsService';
import { copyTextToClipboard } from '../utils/codec';
import { FestiveAvatar } from './FestiveAvatars';

interface GroupMembersViewProps {
  group: GroupDoc;
  members: MemberDoc[];
  myUid: string;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function GroupMembersView({
  group,
  members,
  myUid,
  onNotify,
}: GroupMembersViewProps) {
  const inviteUrl = buildGroupInviteUrl(group.id);
  const whatsappUrl = buildGroupWhatsAppUrl(group.name, inviteUrl);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header + quick invite actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1B4332]">
            Partecipanti ({members.length})
          </h1>
          <p className="text-sm text-[#5A645E] mt-1">
            Chi ha già creato il proprio profilo in “{group.name}”.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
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
            className="min-h-[44px] px-4 rounded-xl bg-white hover:bg-[#F5F0E6] border border-[#E7DFD1] text-[#1C2520] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-4 h-4 text-[#967512]" />
            Copia link
          </button>
        </div>
      </div>

      {/* Charming avatar + deep forest card list inspired by Screenshot 3 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {members.map((member) => {
          const isMe = member.uid === myUid;
          const isOwner = member.uid === group.ownerId;
          return (
            <div
              key={member.uid}
              className="flex items-stretch rounded-2xl overflow-hidden border border-[#E7DFD1] bg-white shadow-2xs"
            >
              {/* Warm cream avatar square */}
              <div className="w-24 bg-[#F5F0E6] flex items-center justify-center p-3 shrink-0 border-r border-[#E7DFD1]">
                <FestiveAvatar avatarId={member.avatarId} size={62} />
              </div>

              {/* Deep forest green info panel */}
              <div className="flex-1 bg-[#1B4332] text-[#FDFBF7] px-5 py-4 flex flex-col justify-center min-w-0">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h2 className="font-display text-2xl font-semibold text-white truncate">
                    {member.displayName}
                  </h2>
                  {isMe && (
                    <span className="text-xs font-semibold text-[#F4E4B7] shrink-0">
                      · Tu
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#FDFBF7]/80 mt-1 tabular-nums">
                  {member.wishlistCount === 0
                    ? 'Lista desideri ancora vuota'
                    : `${member.wishlistCount} ${
                        member.wishlistCount === 1 ? 'desiderio nella lista' : 'desideri nella lista'
                      }`}
                  {isOwner ? ' · Organizzatore' : ''}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-[#5A645E] flex items-center gap-1.5 pt-1">
        <Lock className="w-3.5 h-3.5 text-[#1B4332] shrink-0" />
        Per mantenere il segreto, vedi solo la tua lista e quella della persona che ti viene assegnata.
      </p>
    </div>
  );
}
