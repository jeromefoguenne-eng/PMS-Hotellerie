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
  Sparkles,
  ArrowRight,
  BedDouble,
  TrendingUp,
} from 'lucide-react';
import type { Language, MemberAccount } from '../types/pms';
import { OpenHotelPmsLogo } from './OpenHotelPmsLogo';
import { hashPassword, validatePasswordStrength } from '../lib/security';

interface AuthCharterModalProps {
  lang: Language;
  members: MemberAccount[];
  onLogin: (member: MemberAccount) => void;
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

  const scrollToAuth = (targetTab: 'login' | 'register') => {
    setTab(targetTab);
    setError('');
    authSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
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
      title: 'Timeline Mews & Drag-and-Drop',
      desc: 'Catégories pliables, disponibilités en temps réel, glisser-déposer des chambres et panneau latéral intelligent.',
      accent: 'from-indigo-500 to-blue-500',
    },
    {
      icon: Users,
      title: 'CRM Clients & Guest Portal',
      desc: 'Fiches personnelles complètes, préférences, allergies, suivi des plaintes/retours positifs et self check-in en ligne.',
      accent: 'from-cyan-500 to-teal-500',
    },
    {
      icon: Receipt,
      title: 'Facturation Scindée & PDF',
      desc: 'Séparation Client / Entreprise, TVA et taxe de séjour configurables, factures imprimables PDF et Night Audit.',
      accent: 'from-violet-500 to-purple-500',
    },
    {
      icon: Sliders,
      title: '100 % Modulaire par Hôtel',
      desc: 'Configurez devise, chambres, lits, équipements, carte Bar/Room Service, formules Petit-déj/Spa et ménage au choix.',
      accent: 'from-emerald-500 to-teal-500',
    },
    {
      icon: BarChart2,
      title: 'Statistiques & Traçabilité Équipe',
      desc: 'Graphiques par jour, semaine, mois ou an, partage multi-employés avec droits sur mesure et Audit Log complet.',
      accent: 'from-amber-500 to-orange-500',
    },
    {
      icon: GraduationCap,
      title: 'Simulateur Pédagogique (1–6)',
      desc: '20 scénarios guidés, quiz corrigés, horloge simulée et mode Examen conçu pour les écoles hôtelières.',
      accent: 'from-pink-500 to-rose-500',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white relative overflow-x-hidden">
      {/* Ambient Glowing Background Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="absolute top-1/4 -right-24 w-[480px] h-[480px] rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-[440px] h-[440px] rounded-full bg-emerald-500/15 blur-3xl" />
      </div>

      {/* Sticky Glassmorphic Navbar (Mews.com style) */}
      <header className="sticky top-0 z-40 bg-slate-950/70 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <OpenHotelPmsLogo size="md" />

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#features" className="hover:text-white transition">Fonctionnalités</a>
            <a href="#showcase" className="hover:text-white transition">Aperçu Mews</a>
            <a href="#auth-panel" className="hover:text-white transition">Accès Membre</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => scrollToAuth('login')}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth('register')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 hover:brightness-110 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition"
            >
              Créer un compte gratuit
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-cyan-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PMS Open Source • Inspiré de Mews Operations</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Gérez votre hôtel ou formez vos étudiants sur un{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
              PMS moderne & gratuit
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            {lang === 'fr'
              ? 'OpenHotelPMS réunit la puissance d’une interface Mews (Timeline interactive, CRM, Facturation scindée, Gouvernante, POS) avec une modularité totale pour les petits hôtels et un simulateur pédagogique complet en 6 niveaux.'
              : 'OpenHotelPMS combines a Mews-inspired cloud interface with full hotel customization and a 6-level hospitality training simulator.'}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => scrollToAuth('register')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 hover:brightness-110 text-sm font-bold text-white shadow-xl shadow-indigo-500/30 flex items-center gap-2 transition"
            >
              Démarrer gratuitement <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth('login')}
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/20 text-sm font-semibold text-white transition"
            >
              J’ai déjà un compte
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
            <div>
              <div className="text-xl font-extrabold text-white">100 %</div>
              <div className="text-slate-400">Open Source & Gratuit</div>
            </div>
            <div>
              <div className="text-xl font-extrabold text-cyan-300">20+</div>
              <div className="text-slate-400">Scénarios Hôteliers</div>
            </div>
            <div>
              <div className="text-xl font-extrabold text-emerald-300">Multi-Hôtels</div>
              <div className="text-slate-400">Mémoire & Équipe</div>
            </div>
          </div>
        </div>

        {/* Illustrated Glassmorphic PMS Mockup Preview */}
        <div id="showcase" className="lg:col-span-6">
          <div className="glass-dark rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-xs font-semibold text-slate-300">
                  Timeline Mews • Hôtel Le Palmier
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                LIVE PREVIEW
              </span>
            </div>

            {/* Mini KPIs */}
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-slate-400 flex items-center justify-between">
                  <span>Occupation</span>
                  <BedDouble className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="text-lg font-bold text-white mt-1">82%</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-slate-400 flex items-center justify-between">
                  <span>ADR</span>
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="text-lg font-bold text-white mt-1">65 000 F</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-slate-400">Arrivées</div>
                <div className="text-lg font-bold text-indigo-300 mt-1">12</div>
              </div>
            </div>

            {/* Mini Illustrated Timeline */}
            <div className="rounded-xl bg-slate-900/80 border border-white/10 p-3 space-y-2 text-[11px]">
              <div className="grid grid-cols-6 text-slate-400 font-semibold pb-1 border-b border-white/10">
                <span>Chambre</span>
                <span className="text-center">25/11</span>
                <span className="text-center">26/11</span>
                <span className="text-center">27/11</span>
                <span className="text-center">28/11</span>
                <span className="text-center">29/11</span>
              </div>
              <div className="grid grid-cols-6 items-center gap-1 py-1">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" /> 101 Std
                </span>
                <div className="col-span-3 px-2 py-1 rounded-md bg-gradient-to-r from-indigo-500 to-blue-500 text-white font-semibold truncate">
                  Kofi Mensah (Corporate)
                </div>
              </div>
              <div className="grid grid-cols-6 items-center gap-1 py-1">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" /> 102 Dlx
                </span>
                <div />
                <div className="col-span-4 px-2 py-1 rounded-md bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold truncate">
                  Sarah Jenkins (Suite VIP)
                </div>
              </div>
              <div className="grid grid-cols-6 items-center gap-1 py-1">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" /> 103 Sup
                </span>
                <div className="col-span-2 px-2 py-1 rounded-md bg-amber-500/80 text-white font-semibold truncate">
                  Séminaire UEMOA
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES BENTO GRID */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            Tout l’écosystème hôtelier dans une interface fluide
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Conçu avec la même ergonomie que Mews Operations pour une prise en main immédiate en entreprise comme en salle de cours.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="glass-dark rounded-2xl p-6 hover:bg-white/10 transition group"
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${f.accent} flex items-center justify-center text-white shadow-lg mb-4 group-hover:scale-105 transition`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">{f.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* AUTHENTICATION & CHARTER SECTION */}
      <section id="auth-panel" ref={authSectionRef} className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-14">
        <div className="glass-card rounded-3xl shadow-2xl overflow-hidden text-slate-900">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 mb-6">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setTab('login'); setError(''); }}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
                    tab === 'login'
                      ? 'bg-indigo-600 text-white shadow-sm'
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
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  {lang === 'fr' ? 'Créer un compte gratuit' : 'Free Registration'}
                </button>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Accès sécurisé & sauvegarde multi-projets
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lockoutSeconds > 0}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 disabled:opacity-50 hover:brightness-110 text-white font-bold text-sm transition shadow-md"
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
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'fr' ? 'Profil' : 'Profile'}
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'member' | 'teacher')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white/90 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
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
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:brightness-110 text-white font-bold text-sm transition shadow-md"
                >
                  {lang === 'fr' ? 'Créer mon espace OpenHotelPMS gratuit' : 'Create my free OpenHotelPMS account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 py-6 text-center text-xs text-slate-400">
        OpenHotelPMS — Projet Open Source Éducatif & Hôtelier (HECh / Bénin)
      </footer>
    </div>
  );
};
