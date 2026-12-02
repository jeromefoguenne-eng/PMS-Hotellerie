import React, { useEffect, useState } from 'react';
import { Play, RotateCcw, X, Sparkles } from 'lucide-react';

interface DemoStep {
  xPct: number;
  yPct: number;
  actionLabel: string;
  typedText?: string;
  clickRipple?: boolean;
}

const TAB_SCRIPTS: Record<string, { title: string; steps: DemoStep[] }> = {
  dashboard: {
    title: 'Démo — Tableau de bord',
    steps: [
      { xPct: 28, yPct: 30, actionLabel: 'Consultation du taux d’occupation en direct (82 %)', clickRipple: true },
      { xPct: 68, yPct: 30, actionLabel: 'Vérification des arrivées & départs du jour', clickRipple: true },
      { xPct: 52, yPct: 75, actionLabel: 'Analyse de la courbe d’occupation sur 7 jours', clickRipple: true },
    ],
  },
  planning: {
    title: 'Démo — Timeline & Réservations',
    steps: [
      { xPct: 84, yPct: 21, actionLabel: 'Clic sur "+ Nouvelle Réservation"', clickRipple: true },
      { xPct: 48, yPct: 42, actionLabel: 'Saisie client & séjour...', typedText: 'Aïcha Diallo • Ch. 103 • 2 nuits' },
      { xPct: 58, yPct: 56, actionLabel: 'Glisser-déposer de la barre de réservation vers Ch. 104', clickRipple: true },
    ],
  },
  frontDesk: {
    title: 'Démo — Réception (Check-in / Check-out)',
    steps: [
      { xPct: 36, yPct: 34, actionLabel: 'Sélection de l’arrivée du jour (Marc Dubois)', clickRipple: true },
      { xPct: 72, yPct: 44, actionLabel: 'Vérification pièce d’identité...', typedText: 'Passeport BE-3319022 vérifié ✓' },
      { xPct: 70, yPct: 62, actionLabel: 'Validation Check-in & impression Fiche de Police', clickRipple: true },
    ],
  },
  crm: {
    title: 'Démo — CRM Clients & Expériences',
    steps: [
      { xPct: 26, yPct: 38, actionLabel: 'Ouverture de la fiche Sarah Jenkins (Gold)', clickRipple: true },
      { xPct: 58, yPct: 48, actionLabel: 'Mise à jour des préférences...', typedText: 'Étage élevé, sans gluten, vue calme' },
      { xPct: 60, yPct: 72, actionLabel: 'Ajout retour positif...', typedText: 'Client Content : Accueil VIP très apprécié' },
    ],
  },
  housekeeping: {
    title: 'Démo — Housekeeping & Types de Chambres',
    steps: [
      { xPct: 66, yPct: 22, actionLabel: 'Tri des chambres par Type (Simple, Double, Gold, Suite)', clickRipple: true },
      { xPct: 34, yPct: 45, actionLabel: 'Passage de la Ch. 104 en "Inspectée (Prête)"', clickRipple: true },
      { xPct: 36, yPct: 56, actionLabel: 'Attribution ménage...', typedText: 'Assignée à : Amina K. (Gouvernance)' },
    ],
  },
  billing: {
    title: 'Démo — Facturation Scindée & Night Audit',
    steps: [
      { xPct: 78, yPct: 38, actionLabel: 'Ouverture du Folio OPMS-2601', clickRipple: true },
      { xPct: 65, yPct: 52, actionLabel: 'Bascule hébergement → Payeur "Entreprise"', clickRipple: true },
      { xPct: 82, yPct: 22, actionLabel: 'Édition Facture PDF & Clôture Night Audit (+1J)', clickRipple: true },
    ],
  },
  inventory: {
    title: 'Démo — POS & Stocks sur mesure',
    steps: [
      { xPct: 35, yPct: 32, actionLabel: 'Ajout d’un nouveau service Spa...', typedText: 'Massage Relaxant 60min • 25 000 FCFA' },
      { xPct: 76, yPct: 32, actionLabel: 'Saisie du stock initial...', typedText: 'Quantité : 15' },
      { xPct: 74, yPct: 54, actionLabel: 'Enregistrement d’une vente directe (+1 Vendu)', clickRipple: true },
    ],
  },
  memberStats: {
    title: 'Démo — Mes Statistiques & Graphiques',
    steps: [
      { xPct: 62, yPct: 22, actionLabel: 'Sélection de la granularité "Par Mois"', clickRipple: true },
      { xPct: 38, yPct: 55, actionLabel: 'Survol du graphique des réservations par date', clickRipple: true },
      { xPct: 72, yPct: 55, actionLabel: 'Analyse du taux de remplissage & export CSV', clickRipple: true },
    ],
  },
  configurator: {
    title: 'Démo — Paramétrage & Modules Hôtel',
    steps: [
      { xPct: 65, yPct: 38, actionLabel: 'Activation Room Service & Bar / Restauration', clickRipple: true },
      { xPct: 65, yPct: 54, actionLabel: 'Politique ménage : "Au choix du client (Éco)"', clickRipple: true },
      { xPct: 82, yPct: 22, actionLabel: 'Sauvegarde automatique des paramètres ✓', clickRipple: true },
    ],
  },
  projects: {
    title: 'Démo — Mes Hôtels & Projets',
    steps: [
      { xPct: 72, yPct: 22, actionLabel: 'Clic sur "+ Créer & Paramétrer un Nouvel Hôtel"', clickRipple: true },
      { xPct: 48, yPct: 45, actionLabel: 'Configuration nouvel établissement...', typedText: 'Résidence Océan • 10 ch. • EUR' },
      { xPct: 65, yPct: 65, actionLabel: 'Lancement de l’espace vierge sauvegardé', clickRipple: true },
    ],
  },
  staff: {
    title: 'Démo — Gestion du Personnel & Accès',
    steps: [
      { xPct: 34, yPct: 36, actionLabel: 'Inscription d’un employé...', typedText: 'Nadège T. • reception@hotel.bj' },
      { xPct: 55, yPct: 52, actionLabel: 'Cochage des accès : Timeline, Réception, CRM', clickRipple: true },
      { xPct: 30, yPct: 62, actionLabel: 'Enregistrement des droits sur mesure ✓', clickRipple: true },
    ],
  },
  auditLog: {
    title: 'Démo — Historique Actions Employés',
    steps: [
      { xPct: 55, yPct: 34, actionLabel: 'Filtrage par employé ("Nadège T.")', clickRipple: true },
      { xPct: 48, yPct: 52, actionLabel: 'Traçabilité horodatée de chaque opération', clickRipple: true },
    ],
  },
  pedagogy: {
    title: 'Démo — Parcours Pédagogique (Niveaux 1–6)',
    steps: [
      { xPct: 44, yPct: 33, actionLabel: 'Sélection du Niveau 3 – Réception', clickRipple: true },
      { xPct: 32, yPct: 62, actionLabel: 'Lancement du scénario guidé & Quiz corrigé', clickRipple: true },
    ],
  },
};

interface DemoWalkthroughOverlayProps {
  activeTab: string;
  onExitDemo: () => void;
}

export const DemoWalkthroughOverlay: React.FC<DemoWalkthroughOverlayProps> = ({
  activeTab,
  onExitDemo,
}) => {
  const script = TAB_SCRIPTS[activeTab] || TAB_SCRIPTS.dashboard;
  const [stepIdx, setStepIdx] = useState(0);
  const [typedChars, setTypedChars] = useState('');
  const [isPlaying, setIsPlaying] = useState(true);
  const [ripple, setRipple] = useState(false);

  // Restart animation automatically whenever user clicks a different tab!
  useEffect(() => {
    setStepIdx(0);
    setTypedChars('');
    setIsPlaying(true);
  }, [activeTab]);

  const currentStep = script.steps[stepIdx] || script.steps[0];

  // Typing + step progression timer
  useEffect(() => {
    if (!isPlaying || !currentStep) return;

    setTypedChars('');
    if (currentStep.clickRipple) {
      const rTimer = setTimeout(() => {
        setRipple(true);
        setTimeout(() => setRipple(false), 500);
      }, 650);
      if (!currentStep.typedText) {
        const nextTimer = setTimeout(() => {
          setStepIdx((prev) => (prev + 1 < script.steps.length ? prev + 1 : 0));
        }, 2500);
        return () => {
          clearTimeout(rTimer);
          clearTimeout(nextTimer);
        };
      }
    }

    if (currentStep.typedText) {
      const fullText = currentStep.typedText;
      let charIndex = 0;
      let intervalId: ReturnType<typeof setInterval> | null = null;

      const startTypingTimeout = setTimeout(() => {
        intervalId = setInterval(() => {
          charIndex += 1;
          setTypedChars(fullText.slice(0, charIndex));
          if (charIndex >= fullText.length && intervalId) {
            clearInterval(intervalId);
          }
        }, 45);
      }, 650);

      const nextTimer = setTimeout(() => {
        setStepIdx((prev) => (prev + 1 < script.steps.length ? prev + 1 : 0));
      }, 650 + fullText.length * 45 + 1400);

      return () => {
        clearTimeout(startTypingTimeout);
        if (intervalId) clearInterval(intervalId);
        clearTimeout(nextTimer);
      };
    }

    const fallbackTimer = setTimeout(() => {
      setStepIdx((prev) => (prev + 1 < script.steps.length ? prev + 1 : 0));
    }, 2400);
    return () => clearTimeout(fallbackTimer);
  }, [stepIdx, activeTab, isPlaying, script.steps.length, currentStep]);

  return (
    <>
      {/* Animated Ghost Mouse Cursor + Live Typing Bubble */}
      {isPlaying && currentStep && (
        <div
          className="pointer-events-none fixed z-50 transition-all duration-700 ease-in-out"
          style={{ left: `${currentStep.xPct}%`, top: `${currentStep.yPct}%` }}
        >
          {/* Click Ripple */}
          {ripple && (
            <span className="absolute -left-4 -top-4 w-9 h-9 rounded-full bg-cyan-400/50 animate-ping" />
          )}

          {/* Crisp SVG Mouse Pointer */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            className="drop-shadow-lg -translate-x-1 -translate-y-1"
          >
            <path
              d="M4 2L20 11.5L12.5 13.5L9.5 21L4 2Z"
              fill="#0891B2"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>

          {/* Floating Action & Typing Simulation Bubble */}
          <div className="mt-1 ml-4 max-w-xs bg-slate-900/95 backdrop-blur-md text-white px-3.5 py-2.5 rounded-xl shadow-2xl border border-cyan-400/40 text-xs space-y-1">
            <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{currentStep.actionLabel}</span>
            </div>
            {currentStep.typedText && (
              <div className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 font-mono text-[11px] font-semibold border border-slate-200">
                {typedChars}
                <span className="inline-block w-0.5 h-3.5 bg-cyan-600 ml-0.5 animate-pulse align-middle" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Right Floating Demo Control Bar */}
      <div className="no-print fixed bottom-16 sm:bottom-4 right-4 z-50 bg-slate-900/95 backdrop-blur-xl text-white px-4 py-3 rounded-2xl shadow-2xl border border-white/15 flex flex-wrap items-center gap-3 text-xs">
        <div>
          <div className="font-bold text-cyan-300">{script.title}</div>
          <div className="text-[11px] text-slate-300">
            Cliquez sur n’importe quel onglet pour voir son animation
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold flex items-center gap-1"
          >
            <Play className="w-3.5 h-3.5" /> {isPlaying ? 'Pause' : 'Reprendre'}
          </button>
          <button
            type="button"
            onClick={() => {
              setStepIdx(0);
              setIsPlaying(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold flex items-center gap-1"
            title="Rejouer l'animation"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Rejouer
          </button>
          <button
            type="button"
            onClick={onExitDemo}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-orange-500 hover:brightness-110 font-bold flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> Quitter Démo
          </button>
        </div>
      </div>
    </>
  );
};
