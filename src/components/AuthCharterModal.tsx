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
  const [animStep, setAnimStep] = useState(1);
  const authSectionRef = useRef<HTMLDivElement>(null);

  // Looping live Timeline reservation animation on Landing Page
  useEffect(() => {
    const iv = setInterval(() => {
      setAnimStep((prev) => (prev >= 4 ? 0 : prev + 1));
    }, 1500);
    return () => clearInterval(iv);
  }, []);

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
      title: 'Timeline Interactive & Réservations',
      desc: 'Catégories pliables (Simple, Double, Triple, Silver, Gold, Suite), disponibilités par jour, glisser-déposer des chambres et liste d’attente.',
      accent: 'from-blue-600 to-cyan-500',
    },
    {
      icon: Users,
      title: 'CRM Clients & Portail Check-in',
      desc: 'Fiches personnelles complètes, statuts de fidélité, préférences, allergies et journal des expériences vécues (plaintes ou avis positifs).',
      accent: 'from-emerald-500 to-teal-500',
    },
    {
      icon: Receipt,
      title: 'Facturation Scindée, PDF & Night Audit',
      desc: 'Séparation Client / Entreprise, TVA et taxe de séjour paramétrables, factures imprimables PDF et clôture de journée (+1J).',
      accent: 'from-violet-600 to-fuchsia-500',
    },
    {
      icon: Sliders,
      title: 'Housekeeping & POS 100 % sur mesure',
      desc: 'Statuts chambres (Libre, Occupée, Hors service), choix de la gouvernante, devises EUR/FCFA et catalogue POS libre (Bar, Spa, Massage, Soins).',
      accent: 'from-sky-500 to-indigo-500',
    },
    {
      icon: BarChart2,
      title: 'Gestion du Personnel & Historique Actions',
      desc: 'Inscrivez vos employés, paramétrez précisément leurs accès par module et tracez chaque action effectuée sur l’hôtel.',
      accent: 'from-amber-500 to-orange-500',
    },
    {
      icon: GraduationCap,
      title: 'Statistiques & Parcours Pédagogique (1–6)',
      desc: 'Graphiques par jour, semaine, mois, année ou total, 20 scénarios guidés, quiz corrigés et mode Examen pour les écoles hôtelières.',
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
            <button type="button" onClick={() => scrollToSection('presentation')} className="hover:text-blue-600 transition cursor-pointer">
              Présentation
            </button>
            <button type="button" onClick={() => scrollToSection('features')} className="hover:text-blue-600 transition cursor-pointer">
              Fonctionnalités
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

        {/* Animated Live Timeline Mockup Preview */}
        <div id="showcase" className="lg:col-span-6 scroll-mt-20">
          <div className="glass-card rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="ml-2 text-xs font-bold text-slate-700">
                  Planning en direct • Hôtel Le Palmier
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                ANIMATION LIVE
              </span>
            </div>

            {/* Dynamic KPIs reacting to animated bookings */}
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100">
                <div className="text-slate-600 font-medium flex items-center justify-between">
                  <span>Occupation</span>
                  <BedDouble className="w-3.5 h-3.5 text-blue-600" />
                </div>
                <div className="text-lg font-extrabold text-blue-700 mt-1 tabular-nums transition-all">
                  {animStep === 0 ? '25%' : animStep === 1 ? '45%' : animStep === 2 ? '64%' : animStep === 3 ? '78%' : '92%'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-100">
                <div className="text-slate-600 font-medium flex items-center justify-between">
                  <span>ADR</span>
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-lg font-extrabold text-emerald-700 mt-1 tabular-nums">65 000 F</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-100">
                <div className="text-slate-600 font-medium">Réservations</div>
                <div className="text-lg font-extrabold text-amber-700 mt-1 tabular-nums transition-all">
                  +{animStep}
                </div>
              </div>
            </div>

            {/* Animated Timeline Rows */}
            <div className="rounded-xl bg-white/90 border border-slate-200 p-3 space-y-2 text-[11px] overflow-hidden">
              <div className="grid grid-cols-6 text-slate-500 font-bold pb-1 border-b border-slate-100">
                <span>Chambre</span>
                <span className="text-center">J1</span>
                <span className="text-center">J2</span>
                <span className="text-center">J3</span>
                <span className="text-center">J4</span>
                <span className="text-center">J5</span>
              </div>

              <div className="grid grid-cols-6 items-center gap-1 py-1 min-h-[28px]">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> 101 Dbl
                </span>
                <div
                  className={`col-span-3 px-2 py-1 rounded-md bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-semibold truncate transition-all duration-500 ${
                    animStep >= 1 ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
                  }`}
                >
                  + Kofi Mensah (Corporate)
                </div>
              </div>

              <div className="grid grid-cols-6 items-center gap-1 py-1 min-h-[28px]">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> 102 Gold
                </span>
                <div />
                <div
                  className={`col-span-4 px-2 py-1 rounded-md bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold truncate transition-all duration-500 ${
                    animStep >= 2 ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
                  }`}
                >
                  + Sarah Jenkins (VIP Gold)
                </div>
              </div>

              <div className="grid grid-cols-6 items-center gap-1 py-1 min-h-[28px]">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> 103 Trp
                </span>
                <div
                  className={`col-span-2 px-2 py-1 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold truncate transition-all duration-500 ${
                    animStep >= 3 ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
                  }`}
                >
                  + Séminaire UEMOA
                </div>
                <div
                  className={`col-span-3 px-2 py-1 rounded-md bg-gradient-to-r from-indigo-600 to-violet-500 text-white font-semibold truncate transition-all duration-500 ${
                    animStep >= 4 ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
                  }`}
                >
                  + Aïcha Diallo
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH PRESENTATION & FEATURES SECTION */}
      <section id="presentation" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 scroll-mt-20 space-y-10">
        {/* Full-Width Presentation Card */}
        <div className="glass-card rounded-3xl p-6 sm:p-10 shadow-lg border border-slate-200/90 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Présentation d’OpenHotelPMS
          </h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            <strong>OpenHotelPMS</strong> est une plateforme de gestion hôtelière (<em>Property Management System</em>) open source, gratuite et entièrement modulable, pensée aussi bien pour les <strong>petits hôtels, auberges et résidences</strong> que pour les <strong>écoles et formations en gestion hôtelière</strong>. Chaque établissement démarre sur un espace vierge et personnalise librement sa devise, ses catégories de chambres (Simple, Double, Triple, Silver, Gold, Suite), ses services (Room Service, Bar, Spa, Ménage) et sa fiscalité.
          </p>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            Conçue avec une interface claire, fluide et responsive (PC, tablette et smartphone), l’application centralise toutes les opérations quotidiennes — planning interactif, check-in/out, facturation scindée avec export PDF, CRM clients, gouvernante, POS/stocks, gestion du personnel à accès paramétrables et statistiques graphiques — tout en offrant un parcours pédagogique complet en 6 niveaux et 20 scénarios pratiques.
          </p>
        </div>

        {/* Features Bento Grid inside Presentation */}
        <div id="features" className="scroll-mt-20">
          <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              L’ensemble des fonctionnalités à votre portée
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Tout ce dont vous avez besoin pour piloter un établissement hôtelier ou animer vos cours pratiques.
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
                  <h4 className="text-base font-bold text-slate-900 mb-2">{f.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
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
