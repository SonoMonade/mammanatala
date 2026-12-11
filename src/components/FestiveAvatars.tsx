import { AvatarId } from '../types';

export const AVATAR_OPTIONS: { id: AvatarId; label: string }[] = [
  { id: 'santa', label: 'Babbo' },
  { id: 'reindeer', label: 'Renna' },
  { id: 'hat', label: 'Cappello' },
  { id: 'elf', label: 'Folletto' },
  { id: 'snowman', label: 'Pupazzo' },
  { id: 'star', label: 'Stella' },
];

export function FestiveAvatar({
  avatarId,
  size = 56,
  className = '',
}: {
  avatarId: AvatarId;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {avatarId === 'santa' && (
        <>
          <circle cx="32" cy="32" r="30" fill="#2A6F68" />
          {/* Face */}
          <circle cx="32" cy="35" r="14" fill="#F4C7A1" />
          {/* Fluffy beard */}
          <path
            d="M17 36C17 48 23 55 32 55C41 55 47 48 47 36C44 39 39 40 32 40C25 40 20 39 17 36Z"
            fill="#FDFBF7"
          />
          {/* Eyes & nose */}
          <circle cx="27" cy="33" r="2" fill="#1C2520" />
          <circle cx="37" cy="33" r="2" fill="#1C2520" />
          <circle cx="32" cy="37" r="2.6" fill="#D9383A" />
          {/* Hat */}
          <path d="M17 26C19 14 29 11 40 14C45 15.5 48 20 49 25H17Z" fill="#D9383A" />
          <rect x="15" y="23" width="34" height="6" rx="3" fill="#FDFBF7" />
          <circle cx="49" cy="18" r="4" fill="#FDFBF7" />
        </>
      )}

      {avatarId === 'reindeer' && (
        <>
          <circle cx="32" cy="32" r="30" fill="#3B8C82" />
          {/* Antlers */}
          <path
            d="M23 24L18 14M20 18L15 17M41 24L46 14M44 18L49 17"
            stroke="#5A3921"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Ears */}
          <ellipse cx="18" cy="30" rx="5" ry="3" transform="rotate(-18 18 30)" fill="#8C6239" />
          <ellipse cx="46" cy="30" rx="5" ry="3" transform="rotate(18 46 30)" fill="#8C6239" />
          {/* Head */}
          <circle cx="32" cy="37" r="15" fill="#9E7147" />
          {/* Eyes */}
          <circle cx="26.5" cy="34" r="2.2" fill="#1C2520" />
          <circle cx="37.5" cy="34" r="2.2" fill="#1C2520" />
          {/* Red nose */}
          <circle cx="32" cy="40" r="4" fill="#D9383A" />
        </>
      )}

      {avatarId === 'hat' && (
        <>
          <circle cx="32" cy="32" r="30" fill="#F2B8B5" />
          {/* Hair */}
          <path d="M18 35C18 45 21 49 24 49H40C43 49 46 45 46 35Z" fill="#C9A227" />
          {/* Face */}
          <circle cx="32" cy="37" r="12" fill="#F6CEAC" />
          {/* Eyes & smile */}
          <circle cx="28" cy="36" r="1.8" fill="#1C2520" />
          <circle cx="36" cy="36" r="1.8" fill="#1C2520" />
          <path
            d="M28 41.5C29.5 43.5 34.5 43.5 36 41.5"
            stroke="#9B1C1E"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Santa hat */}
          <path d="M18 29C21 17 33 14 44 21L46 29H18Z" fill="#D9383A" />
          <rect x="17" y="27" width="30" height="5.5" rx="2.75" fill="#FDFBF7" />
          <circle cx="46" cy="21" r="3.8" fill="#FDFBF7" />
        </>
      )}

      {avatarId === 'elf' && (
        <>
          <circle cx="32" cy="32" r="30" fill="#E8D8B0" />
          {/* Pointy ears */}
          <path d="M17 34L12 31L18 39Z" fill="#F4C7A1" />
          <path d="M47 34L52 31L46 39Z" fill="#F4C7A1" />
          {/* Face */}
          <circle cx="32" cy="38" r="13" fill="#F4C7A1" />
          {/* Eyes & smile */}
          <circle cx="27.5" cy="36" r="2" fill="#1C2520" />
          <circle cx="36.5" cy="36" r="2" fill="#1C2520" />
          <path
            d="M28 42C30 44.5 34 44.5 36 42"
            stroke="#1B4332"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Elf hat */}
          <path d="M18 29L32 11L46 29H18Z" fill="#1B4332" />
          <rect x="17" y="27" width="30" height="5" rx="2.5" fill="#D9383A" />
          <circle cx="32" cy="12" r="3.5" fill="#D4AF37" />
        </>
      )}

      {avatarId === 'snowman' && (
        <>
          <circle cx="32" cy="32" r="30" fill="#1B4332" />
          {/* Snowman head */}
          <circle cx="32" cy="39" r="14" fill="#FDFBF7" />
          {/* Eyes */}
          <circle cx="27.5" cy="36" r="2" fill="#1C2520" />
          <circle cx="36.5" cy="36" r="2" fill="#1C2520" />
          {/* Carrot nose */}
          <path d="M32 38L41 40.5L32 42Z" fill="#E07A2F" />
          {/* Scarf */}
          <rect x="20" y="49" width="24" height="5" rx="2.5" fill="#D9383A" />
          {/* Top hat */}
          <rect x="23" y="13" width="18" height="13" rx="2" fill="#1C2520" />
          <rect x="18" y="24" width="28" height="4" rx="2" fill="#1C2520" />
          <rect x="23" y="21" width="18" height="3" fill="#D9383A" />
        </>
      )}

      {avatarId === 'star' && (
        <>
          <circle cx="32" cy="32" r="30" fill="#D9383A" />
          <path
            d="M32 13L37.4 24.4L50 26.1L40.8 34.8L43.1 47.3L32 41.2L20.9 47.3L23.2 34.8L14 26.1L26.6 24.4L32 13Z"
            fill="#F4D35E"
            stroke="#FDFBF7"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="28.5" cy="31.5" r="1.8" fill="#1C2520" />
          <circle cx="35.5" cy="31.5" r="1.8" fill="#1C2520" />
          <path
            d="M29.5 35.5C30.8 37 33.2 37 34.5 35.5"
            stroke="#1C2520"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

/**
 * Playful minimalist flat Secret Santa doing "shhh" inspired by the user's reference.
 */
export function SecretSantaIllustration({ className = 'w-44 h-44' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Boots */}
      <ellipse cx="74" cy="160" rx="12" ry="7" fill="#111614" />
      <ellipse cx="106" cy="160" rx="12" ry="7" fill="#111614" />
      {/* Legs */}
      <rect x="70" y="136" width="9" height="22" rx="4" fill="#D9383A" />
      <rect x="101" y="136" width="9" height="22" rx="4" fill="#D9383A" />
      {/* Coat body */}
      <path d="M54 96C54 84 68 78 90 78C112 78 126 84 126 96L131 140H49L54 96Z" fill="#D9383A" />
      {/* Belt */}
      <rect x="51" y="114" width="78" height="10" fill="#111614" />
      <rect x="82" y="112" width="16" height="14" rx="2" stroke="#D4AF37" strokeWidth="3" fill="none" />
      {/* Coat fur trim */}
      <rect x="46" y="134" width="88" height="11" rx="5.5" fill="#FDFBF7" />
      {/* Face */}
      <circle cx="90" cy="64" r="22" fill="#F4BFA0" />
      {/* Fluffy beard */}
      <path
        d="M62 68C62 96 74 110 90 110C106 110 118 96 118 68C111 74 102 76 90 76C78 76 69 74 62 68Z"
        fill="#FDFBF7"
      />
      {/* Round dark glasses */}
      <circle cx="80" cy="61" r="6.5" fill="#111614" />
      <circle cx="100" cy="61" r="6.5" fill="#111614" />
      <line x1="86.5" y1="61" x2="93.5" y2="61" stroke="#111614" strokeWidth="2.2" />
      {/* Rosy nose */}
      <circle cx="90" cy="67" r="4.8" fill="#D9383A" />
      {/* Hat */}
      <path d="M64 51C68 27 89 20 112 31C118 34 124 41 124 51H64Z" fill="#D9383A" />
      <rect x="61" y="47" width="66" height="11" rx="5.5" fill="#FDFBF7" />
      <circle cx="127" cy="40" r="8" fill="#FDFBF7" />
      {/* Shushing arm & gloved finger to lips */}
      <path
        d="M64 98C70 90 80 84 88 80"
        stroke="#D9383A"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle cx="90" cy="79" r="6" fill="#111614" />
      <rect x="88" y="69" width="4.2" height="12" rx="2.1" fill="#111614" />
    </svg>
  );
}
