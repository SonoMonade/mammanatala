import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { LogIn } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { SecretSantaIllustration } from './FestiveAvatars';

interface AuthScreenProps {
  pendingInviteCode: string | null;
}

export function AuthScreen({ pendingInviteCode }: AuthScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In error:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Accesso annullato. Riprova quando sei pronto.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          'Il browser ha bloccato la finestra di accesso Google. Consenti i popup per questo sito e riprova.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'Dominio non ancora autorizzato in Firebase Authentication. Apri l’app dal link ufficiale o autorizza il dominio nella console Firebase.'
        );
      } else {
        setErrorMsg(
          `Errore durante l’accesso con Google${code ? ` (${code})` : ''}. Riprova.`
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-3xl bg-white border border-[#E7DFD1] rounded-3xl overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-12">
        {/* Left playful Secret Santa panel */}
        <div className="md:col-span-5 bg-[#1B4332] text-[#FDFBF7] p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-4">
          <SecretSantaIllustration className="w-44 h-44" />
          <p className="text-xs font-medium text-[#F4E4B7]/90 max-w-[200px] leading-relaxed">
            Nessuno saprà chi ha pescato chi — nemmeno l’organizzatore.
          </p>
        </div>

        {/* Right clean invitation & sign-in card */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-[#D9383A] tracking-wide">
              {pendingInviteCode
                ? 'Sei stato invitato a un gruppo!'
                : 'Scambio regali segreto'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1B4332] leading-[1.08] text-balance">
              Babbo Segreto
            </h1>
            <p className="text-[15px] text-[#5A645E] leading-relaxed">
              Accedi per entrare nel tuo profilo, scrivere la tua lista dei desideri con i link e scoprire in segreto a chi dovrai fare il regalo.
            </p>
          </div>

          <div className="space-y-3">
            {errorMsg && (
              <p role="alert" className="text-sm font-medium text-[#D9383A]">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[52px] px-6 rounded-xl bg-[#D9383A] hover:bg-[#BF2C2E] disabled:opacity-60 text-white font-semibold text-base inline-flex items-center justify-center gap-2.5 shadow-xs transition-colors cursor-pointer"
            >
              <LogIn className="w-5 h-5" />
              {signingIn ? 'Accesso in corso...' : 'Accedi con Google'}
            </button>

            <p className="text-xs text-[#5A645E] text-center">
              Ogni partecipante vede solo il proprio profilo e la persona a lui assegnata.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
