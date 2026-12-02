import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  LogIn,
  CalendarRange,
  Users,
  Receipt,
  Sliders,
  BarChart2,
  GraduationCap,
  ArrowRight,
  BedDouble,
  TrendingUp,
  PlayCircle,
} from 'lucide-react';
import type { Language, MemberAccount } from '../types/pms';
import { OpenHotelPmsLogo } from './OpenHotelPmsLogo';
import { hashPassword, validatePasswordStrength } from '../lib/security';
import { loadCloudConfig } from '../lib/storage';
import { startSocialOAuth, type SocialProvider } from '../lib/oauth';

interface AuthCharterModalProps {
  lang: Language;
  members: MemberAccount[];
  onLogin: (member: MemberAccount) => void;
  onLaunchDemo: () => void;
  onRegister: (data: {
    name: string;
    email: string;
    passwordHash: string;
    organization: string;
    role: 'member' | 'teacher';
  }) => void;
}

export const AuthCharterModal: React.FC<AuthCharterModalProps> = ({
  lang,
  members,
  onLogin,
  onLaunchDemo,
  onRegister,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState<'member' | 'teacher'>('member');
  const [charterAccepted, setCharterAccepted] = useState(false);
  const [error, setError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const authSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockoutSeconds((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToAuth = (targetTab: 'login' | 'register') => {
    setTab(targetTab);
    setError('');
    authSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSocialClick = (provider: SocialProvider) => {
    if (tab === 'register' && !charterAccepted) {
      setError(
        lang === 'fr'
          ? 'Veuillez d’abord cocher la Charte OpenHotelPMS ci-dessus avant de continuer avec Google, Apple ou Facebook.'
          : 'Please accept the OpenHotelPMS Charter above before continuing.'
      );
      return;
    }
    const res = startSocialOAuth(provider, loadCloudConfig());
    if (!res.started && res.error) {
      setError(res.error);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;

    const cleanEmail = email.trim().toLowerCase();
    const computedHash = await hashPassword(cleanEmail, password);
    const found = members.find(
      (m) => m.email.toLowerCase() === cleanEmail && m.passwordHash === computedHash
    );

    if (!found) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= 5) {
        setLockoutSeconds(60);
        setFailedAttempts(0);
        setError('Trop de tentatives échouées. Connexion bloquée pendant 60 secondes.');
      } else {
        setError(
          lang === 'fr'
            ? `Identifiants incorrects (${5 - nextFails} essai(s) restant(s)).`
            : `Invalid credentials (${5 - nextFails} attempts left).`
        );
      }
      return;
    }

    if (found.status === 'suspended') {
      setError(lang === 'fr' ? 'Ce compte a été suspendu par l’administrateur.' : 'This account has been suspended.');
      return;
    }

    setFailedAttempts(0);
    onLogin(found);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password || !organization.trim()) {
      setError(lang === 'fr' ? 'Veuillez remplir tous les champs.' : 'Please fill in all fields.');
      return;
    }
    const pwdError = validatePasswordStrength(password);
    if (pwdError) {
      setError(pwdError);
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (members.some((m) => m.email.toLowerCase() === cleanEmail)) {
      setError(lang === 'fr' ? 'Un compte existe déjà avec cet e-mail.' : 'An account with this email already exists.');
      return;
    }
    if (!charterAccepted) {
      setError(
        lang === 'fr'
          ? 'Vous devez accepter la Charte OpenHotelPMS et le partage de vos coordonnées et statistiques pour créer un compte gratuit.'
          : 'You must accept the OpenHotelPMS Charter and statistics sharing agreement.'
      );
      return;
    }
    const passwordHash = await hashPassword(cleanEmail, password);
    onRegister({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      organization: organization.trim(),
      role,
    });
  };

  const features = [
    {
      icon: CalendarRange,
      title: 'Planning & Timeline Interactive',
      desc: 'Catégories pliables, disponibilités en temps réel, glisser-déposer des chambres et panneau latéral de gestion.',
      accent: 'from-blue-600 to-cyan-500',
    },
    {
      icon: Users,
      title: 'CRM Clients & Check-in en ligne',
      desc: 'Fiches personnelles complètes, préférences, allergies, suivi des plaintes/retours positifs et portail client.',
      accent: 'from-emerald-500 to-teal-500',
    },
    {
      icon: Receipt,
      title: 'Facturation Scindée & PDF',
      desc: 'Séparation Client / Entreprise, TVA et taxe de séjour configurables, factures imprimables PDF et Night Audit.',
      accent: 'from-violet-600 to-fuchsia-500',
    },
    {
      icon: Sliders,
      title: '100 % Modulaire par Hôtel',
      desc: 'Configurez devise, chambres, lits, équipements, carte Bar/Room Service, formules Petit-déj/Spa et ménage au choix.',
      accent: 'from-sky-500 to-indigo-500',
    },
    {
      icon: BarChart2,
      title: 'Gestion du Personnel (Accès paramétrables)',
      desc: 'Inscrivez vos employés (réception, gouvernance, spa, comptabilité), attribuez des accès sur mesure par module et suivez chaque action.',
      accent: 'from-amber-500 to-orange-500',
    },
    {
      icon: GraduationCap,
      title: 'Simulateur Pédagogique (1–6)',
      desc: '20 scénarios guidés, quiz corrigés, horloge simulée et mode Examen conçu pour les écoles hôtelières.',
      accent: 'from-rose-500 to-pink-500',
    },
  ];

  return (
    <div className="min-h-screen mesh-bg text-slate-900 relative overflow-x-hidden">
      {/* Bright Ambient Color Blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-blue-400/20 blur-3xl" />
        <div className="absolute top-1/4 -right-24 w-[460px] h-[460px] rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-[420px] h-[420px] rounded-full bg-amber-300/20 blur-3xl" />
      </div>

      {/* Sticky Light Glassmorphic Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <OpenHotelPmsLogo size="md" />

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <button type="button" onClick={() => scrollToSection('features')} className="hover:text-blue-600 transition cursor-pointer">
              Fonctionnalités
            </button>
            <button type="button" onClick={() => scrollToSection('showcase')} className="hover:text-blue-600 transition cursor-pointer">
              Aperçu
            </button>
            <button type="button" onClick={() => scrollToSection('auth-panel')} className="hover:text-blue-600 transition cursor-pointer">
              Accès Membre
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onLaunchDemo}
              className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-xs font-bold text-amber-800 flex items-center gap-1.5 transition"
            >
              <PlayCircle className="w-4 h-4 text-amber-600" /> Démo
            </button>
            <button
              type="button"
              onClick={onLaunchDemo}
              className="px-6 py-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-sm font-bold text-amber-900 flex items-center gap-2 shadow-xs transition"
            >
              <PlayCircle className="w-4 h-4 text-amber-600" /> Voir la Démo interactive
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth('login')}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 transition"
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth('register')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 hover:brightness-110 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition"
            >
              Créer un compte gratuit
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-slate-900">
            Gérez votre hôtel ou formez vos étudiants sur un{' '}
            <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-500 bg-clip-text text-transparent">
              PMS moderne & gratuit
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            {lang === 'fr'
              ? 'OpenHotelPMS réunit une interface fluide (Timeline interactive, CRM Clients, Facturation scindée, Gouvernante, POS) avec une modularité totale pour les petits hôtels et un simulateur pédagogique complet en 6 niveaux.'
              : 'OpenHotelPMS combines a modern cloud interface with full hotel customization and a 6-level hospitality training simulator.'}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => scrollToAuth('register')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 hover:brightness-110 text-sm font-bold text-white shadow-lg shadow-blue-500/25 flex items-center gap-2 transition"
            >
              Démarrer gratuitement <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onLaunchDemo}
              className="px-6 py-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-sm font-bold text-amber-900 flex items-center gap-2 shadow-xs transition"
            >
              <PlayCircle className="w-4 h-4 text-amber-600" /> Voir la Démo interactive
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth('login')}
              className="px-6 py-3 rounded-xl bg-white/85 hover:bg-white backdrop-blur-md border border-slate-300 text-sm font-bold text-slate-800 shadow-xs transition"
            >
              J’ai déjà un compte
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 text-xs">
            <div>
              <div className="text-xl font-extrabold text-blue-600">100 %</div>
              <div className="text-slate-600 font-medium">Open Source & Gratuit</div>
            </div>
            <div>
              <div className="text-xl font-extrabold text-emerald-600">20+</div>
              <div className="text-slate-600 font-medium">Scénarios Hôteliers</div>
            </div>
            <div>
              <div className="text-xl font-extrabold text-amber-600">Multi-Hôtels</div>
              <div className="text-slate-600 font-medium">Mémoire & Équipe</div>
            </div>
          </div>
        </div>

        {/* Illustrated Bright Glassmorphic PMS Mockup Preview */}
        <div id="showcase" className="lg:col-span-6 scroll-mt-20">
          <div className="glass-card rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="ml-2 text-xs font-bold text-slate-700">
                  Planning • Hôtel Le Palmier
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                TEMPS RÉEL
              </span>
            </div>

            {/* Mini KPIs */}
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100">
                <div className="text-slate-600 font-medium flex items-center justify-between">
                  <span>Occupation</span>
                  <BedDouble className="w-3.5 h-3.5 text-blue-600" />
                </div>
                <div className="text-lg font-extrabold text-blue-700 mt-1">82%</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-100">
                <div className="text-slate-600 font-medium flex items-center justify-between">
                  <span>ADR</span>
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-lg font-extrabold text-emerald-700 mt-1">65 000 F</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-100">
                <div className="text-slate-600 font-medium">Arrivées</div>
                <div className="text-lg font-extrabold text-amber-700 mt-1">12</div>
              </div>
            </div>

            {/* Mini Illustrated Timeline */}
            <div className="rounded-xl bg-white/90 border border-slate-200 p-3 space-y-2 text-[11px]">
              <div className="grid grid-cols-6 text-slate-500 font-bold pb-1 border-b border-slate-100">
                <span>Chambre</span>
                <span className="text-center">25/11</span>
                <span className="text-center">26/11</span>
                <span className="text-center">27/11</span>
                <span className="text-center">28/11</span>
                <span className="text-center">29/11</span>
              </div>
              <div className="grid grid-cols-6 items-center gap-1 py-1">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> 101 Std
                </span>
                <div className="col-span-3 px-2 py-1 rounded-md bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold truncate">
                  Kofi Mensah (Corporate)
                </div>
              </div>
              <div className="grid grid-cols-6 items-center gap-1 py-1">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> 102 Dlx
                </span>
                <div />
                <div className="col-span-4 px-2 py-1 rounded-md bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold truncate">
                  Sarah Jenkins (Suite VIP)
                </div>
              </div>
              <div className="grid grid-cols-6 items-center gap-1 py-1">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> 103 Sup
                </span>
                <div className="col-span-2 px-2 py-1 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold truncate">
                  Séminaire UEMOA
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES BENTO GRID */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-14 scroll-mt-20">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Tout l’écosystème hôtelier dans une interface fluide
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Une prise en main immédiate pour la gestion quotidienne des établissements comme pour l’apprentissage en salle de cours.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="glass-card rounded-2xl p-6 hover:shadow-lg hover:-translate-y-0.5 transition group"
              >
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.accent} flex items-center justify-center text-white shadow-md mb-4 group-hover:scale-105 transition`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* AUTHENTICATION & CHARTER SECTION */}
      <section id="auth-panel" ref={authSectionRef} className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-14 scroll-mt-20">
        <div className="glass-card rounded-3xl shadow-2xl overflow-hidden text-slate-900">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 mb-6">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setTab('login'); setError(''); }}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
                    tab === 'login'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  {lang === 'fr' ? 'Connexion Membre' : 'Member Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('register'); setError(''); }}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
                    tab === 'register'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  {lang === 'fr' ? 'Créer un compte gratuit' : 'Free Registration'}
                </button>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Sauvegarde automatique & multi-projets
              </span>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Social OAuth Buttons (Google, Apple, Facebook) */}
            <div className="mb-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSocialClick('google')}
                  className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-center gap-2 shadow-2xs transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialClick('apple')}
                  className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white flex items-center justify-center gap-2 shadow-2xs transition"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
                  </svg>
                  Apple
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialClick('facebook')}
                  className="py-2.5 px-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-xs font-bold text-white flex items-center justify-center gap-2 shadow-2xs transition"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
                  </svg>
                  Facebook
                </button>
              </div>
              <div className="relative flex py-3 items-center">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                  ou par e-mail
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>
            </div>

            {tab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4 max-w-md mx-auto py-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'fr' ? 'Mot de passe' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lockoutSeconds > 0}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 disabled:opacity-50 hover:brightness-110 text-white font-bold text-sm transition shadow-md"
                >
                  {lockoutSeconds > 0
                    ? `Patientez ${lockoutSeconds}s...`
                    : lang === 'fr'
                    ? 'Accéder à mon espace OpenHotelPMS'
                    : 'Enter OpenHotelPMS Workspace'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'fr' ? 'Nom complet' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Jean Houndjo"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'fr' ? 'Profil' : 'Profile'}
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'member' | 'teacher')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="member">{lang === 'fr' ? 'Hôtelier / Étudiant' : 'Hotelier / Student'}</option>
                      <option value="teacher">{lang === 'fr' ? 'Enseignant / Formateur' : 'Teacher / Trainer'}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="contact@monhotel.bj"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'fr' ? 'Mot de passe (8+ car., Maj, Chiffre, Spécial)' : 'Password (strong)'}
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Ex: Hotel2026@"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'fr' ? 'Établissement / École / Hôtel' : 'Hotel / School Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Ex: Résidence Les Cocotiers — Ouidah"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3.5 text-xs text-slate-700 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    {lang === 'fr'
                      ? 'Charte OpenHotelPMS — Statistiques & Contact Membre'
                      : 'OpenHotelPMS Charter — Statistics & Member Contact'}
                  </div>
                  <div className="max-h-24 overflow-y-auto pr-1 text-[11px] leading-relaxed text-slate-600 space-y-1">
                    <p>
                      <strong>1. Gratuité & Open Source :</strong> OpenHotelPMS est mis à disposition gratuitement pour la formation hôtelière et la gestion de petits établissements.
                    </p>
                    <p>
                      <strong>2. Partage des statistiques & E-mail :</strong> En créant un compte membre, vous acceptez de partager avec le propriétaire du site votre adresse e-mail (afin de pouvoir vous contacter) ainsi que vos statistiques d’utilisation (chambres réservées, chiffre d’affaires, articles vendus, taux d’occupation, modules activés).
                    </p>
                  </div>
                  <label className="flex items-start gap-2 pt-1 cursor-pointer font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={charterAccepted}
                      onChange={(e) => setCharterAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                      {lang === 'fr'
                        ? 'J’ai lu et j’accepte la Charte OpenHotelPMS, la collecte de mon e-mail de contact et le partage de mes statistiques.'
                        : 'I accept the OpenHotelPMS Charter, contact email collection, and statistics sharing.'}
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 hover:brightness-110 text-white font-bold text-sm transition shadow-md"
                >
                  {lang === 'fr' ? 'Créer mon espace OpenHotelPMS gratuit' : 'Create my free OpenHotelPMS account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-slate-200/80 py-6 text-center text-xs text-slate-500">
        OpenHotelPMS — Projet Open Source Éducatif & Hôtelier (HECh / Bénin)
      </footer>
    </div>
  );
};
