import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  CalendarRange,
  LogIn,
  Receipt,
  Sparkles,
  Package,
  BarChart3,
  BarChart2,
  Sliders,
  GraduationCap,
  FolderKanban,
  ShieldAlert,
  Search,
  Clock,
  LogOut,
  Globe,
  Moon,
  History,
  Menu,
  X,
  Plus,
  CheckCircle2,
  Cloud,
  Users,
  PanelLeftClose,
  PanelLeftOpen,
  Smartphone,
  HelpCircle,
} from 'lucide-react';
import type {
  CatalogItem,
  CurrencyCode,
  FolioCategory,
  Guest,
  HotelConfig,
  HotelProject,
  Language,
  MemberAccount,
  PaymentMethod,
  PedagogicalMode,
  ProjectActionLog,
  ProjectCollaborator,
  Reservation,
  Room,
  RoomStatus,
  RoomType,
  SiteVisitEvent,
  StaffMember,
  TelemetryEvent,
  UserRole,
} from './types/pms';
import { translations } from './i18n/translations';
import {
  appendTelemetry,
  loadCloudConfig,
  loadCurrentMemberId,
  loadMembers,
  loadSiteVisits,
  loadTelemetry,
  recordSiteVisit,
  saveCurrentMemberId,
  saveMembers,
  saveTelemetry,
} from './lib/storage';
import { pullStateFromSupabase, pushStateToSupabase } from './lib/supabaseSync';
import { buildRooms, createBlankProject, createCotonouProject } from './data/seedData';
import { addDays, diffNights, getTodayDateStr } from './lib/format';
import { hashPassword, validatePasswordStrength } from './lib/security';
import { handleOAuthReturn } from './lib/oauth';
import { PEDAGOGICAL_SCENARIOS } from './data/pedagogyData';
import { OpenHotelPmsLogo } from './components/OpenHotelPmsLogo';
import { AuthCharterModal } from './components/AuthCharterModal';
import { DashboardView } from './components/DashboardView';
import { TimelinePlanningView } from './components/TimelinePlanningView';
import { ReservationDrawer } from './components/ReservationDrawer';
import { FrontDeskBillingView } from './components/FrontDeskBillingView';
import { HousekeepingInventoryView } from './components/HousekeepingInventoryView';
import { ConfiguratorProjectsView } from './components/ConfiguratorProjectsView';
import { PedagogyReportsView } from './components/PedagogyReportsView';
import { AdminSpaceView } from './components/AdminSpaceView';
import { MemberStatsView } from './components/MemberStatsView';
import { AuditLogTeamView, ROLE_DEFAULT_PERMISSIONS } from './components/AuditLogTeamView';
import { GuestCrmView } from './components/GuestCrmView';
import { GuestPortalModal } from './components/GuestPortalModal';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { StaffManagementView } from './components/StaffManagementView';
import { DemoWalkthroughOverlay } from './components/DemoWalkthroughOverlay';

export function App() {
  const [lang, setLang] = useState<Language>('fr');
  const [members, setMembers] = useState<MemberAccount[]>(() => loadMembers());
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>(() => loadTelemetry());
  const [siteVisits, setSiteVisits] = useState<SiteVisitEvent[]>(() => loadSiteVisits());
  const [currentMemberId, setCurrentMemberId] = useState<string | null>(() => loadCurrentMemberId());
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedResId, setSelectedResId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showGuestPortal, setShowGuestPortal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoProject, setDemoProject] = useState<HotelProject | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [lastSavedTime, setLastSavedTime] = useState<string>(() =>
    new Date().toTimeString().slice(0, 8)
  );
  const [cloudSynced, setCloudSynced] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const t = translations[lang];

  // Auto-pull from Supabase + handle OAuth redirect (Google / Apple / Facebook) on mount
  useEffect(() => {
    const cfg = loadCloudConfig();
    if (cfg.enabled) {
      pullStateFromSupabase(cfg).then((remote) => {
        if (remote) {
          setMembers(remote.members);
          setTelemetry(remote.telemetry);
          saveMembers(remote.members);
          saveTelemetry(remote.telemetry);
          setCloudSynced(true);
        }
      });
    }
    handleOAuthReturn(cfg).then((socialUser) => {
      if (!socialUser) return;
      const existing = loadMembers().find(
        (m) => m.email.toLowerCase() === socialUser.email.toLowerCase()
      );
      if (existing) {
        handleLogin(existing);
      } else {
        handleRegister({
          name: socialUser.name,
          email: socialUser.email,
          passwordHash: `oauth:${socialUser.provider}:${Date.now()}`,
          organization: `Hôtel de ${socialUser.name}`,
          role: 'member',
        });
      }
    });
  }, []);

  // Auto-save at instant T + optional Cloud push
  useEffect(() => {
    saveMembers(members);
    setLastSavedTime(new Date().toTimeString().slice(0, 8));
    const cfg = loadCloudConfig();
    if (cfg.enabled) {
      pushStateToSupabase(cfg, members, telemetry).then((ok) => setCloudSynced(ok));
    }
  }, [members, telemetry]);

  useEffect(() => {
    saveCurrentMemberId(currentMemberId);
  }, [currentMemberId]);

  // Projects owned by currentMember + projects shared with currentMember's email as collaborator
  const realMember = members.find((m) => m.id === currentMemberId) || null;
  const demoMember: MemberAccount | null = isDemoMode && demoProject
    ? {
        id: 'demo-visitor',
        email: 'demo@openhotelpms.org',
        passwordHash: '',
        name: 'Visiteur Démo',
        organization: 'Hôtel Le Palmier (Exemple)',
        role: 'member',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        charterAccepted: true,
        activeProjectId: demoProject.id,
        projects: [demoProject],
      }
    : null;

  const currentMember = isDemoMode ? demoMember : realMember;
  const sharedProjectsFromOthers = currentMember
    ? members
        .filter((m) => m.id !== currentMember.id)
        .flatMap((m) =>
          m.projects.filter((p) =>
            p.collaborators?.some((c) => c.email.toLowerCase() === currentMember.email.toLowerCase())
          )
        )
    : [];
  const accessibleProjects = currentMember
    ? [...currentMember.projects, ...sharedProjectsFromOthers]
    : [];

  const activeProject =
    accessibleProjects.find((p) => p.id === currentMember?.activeProjectId) ||
    accessibleProjects[0] ||
    null;

  // Auto-sync date to real today when project date is behind today (unless user advanced it)
  useEffect(() => {
    if (!activeProject) return;
    const realToday = getTodayDateStr();
    if (activeProject.simulatedDate < realToday) {
      updateActiveProject((p) => ({ ...p, simulatedDate: realToday }));
    }
  }, [activeProject?.id]);

  const isProjectOwner = Boolean(
    currentMember && activeProject && currentMember.projects.some((p) => p.id === activeProject.id)
  );

  const collaboratorEntry =
    !isProjectOwner && currentMember && activeProject
      ? activeProject.collaborators?.find(
          (c) => c.email.toLowerCase() === currentMember.email.toLowerCase()
        )
      : undefined;

  const allowedFeatures: string[] | null = collaboratorEntry
    ? collaboratorEntry.permissions || ROLE_DEFAULT_PERMISSIONS[collaboratorEntry.role]
    : null;

  const logAction = (
    proj: HotelProject,
    category: ProjectActionLog['category'],
    action: string,
    details: string
  ): ProjectActionLog[] => {
    if (!currentMember) return proj.actionLog || [];
    const entry: ProjectActionLog = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
      actorName: currentMember.name,
      actorEmail: currentMember.email,
      category,
      action,
      details,
    };
    return [entry, ...(proj.actionLog || [])].slice(0, 300);
  };

  const updateActiveProject = (updater: (proj: HotelProject) => HotelProject) => {
    if (!currentMember || !activeProject) return;
    if (isDemoMode) {
      setDemoProject((prev) => (prev ? { ...updater(prev), updatedAt: new Date().toISOString() } : prev));
      return;
    }
    setMembers((prev) =>
      prev.map((m) => {
        const ownsProj = m.projects.some((p) => p.id === activeProject.id);
        if (!ownsProj) return m;
        return {
          ...m,
          lastActiveAt: m.id === currentMember.id ? new Date().toISOString() : m.lastActiveAt,
          projects: m.projects.map((p) =>
            p.id === activeProject.id ? { ...updater(p), updatedAt: new Date().toISOString() } : p
          ),
        };
      })
    );
  };

  const trackEvent = (
    type: TelemetryEvent['type'],
    detail: string,
    deltas: { revenue?: number; rooms?: number; items?: number } = {}
  ) => {
    if (!currentMember || !activeProject) return;
    const updated = appendTelemetry({
      memberId: currentMember.id,
      memberName: currentMember.name,
      projectId: activeProject.id,
      projectName: activeProject.name,
      type,
      revenueDelta: deltas.revenue || 0,
      roomsDelta: deltas.rooms || 0,
      itemsDelta: deltas.items || 0,
      currency: activeProject.config.currency,
      detail,
    });
    setTelemetry(updated);
  };

  const handleLogin = (member: MemberAccount) => {
    setCurrentMemberId(member.id);
    setActiveTab('dashboard');
    if (!member.hasSeenOnboarding) {
      setShowOnboarding(true);
    }
    setSiteVisits(recordSiteVisit({ memberId: member.id, memberName: member.name, language: lang, tab: 'dashboard' }));
  };

  const handleRegister = (data: {
    name: string;
    email: string;
    passwordHash: string;
    organization: string;
    role: 'member' | 'teacher';
  }) => {
    const newProj = createBlankProject(
      `proj-${Date.now()}`,
      data.organization,
      data.name,
      data.email
    );
    const newMember: MemberAccount = {
      id: `mem-${Date.now()}`,
      email: data.email,
      passwordHash: data.passwordHash,
      name: data.name,
      organization: data.organization,
      role: data.role,
      status: 'active',
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      charterAccepted: true,
      charterAcceptedAt: new Date().toISOString(),
      activeProjectId: newProj.id,
      projects: [newProj],
    };
    setMembers((prev) => [...prev, newMember]);
    setCurrentMemberId(newMember.id);
    setActiveTab('projects');
    setShowOnboarding(true);
    const updated = appendTelemetry({
      memberId: newMember.id,
      memberName: newMember.name,
      projectId: newProj.id,
      projectName: newProj.name,
      type: 'project_created',
      revenueDelta: 0,
      roomsDelta: 0,
      itemsDelta: 0,
      currency: newProj.config.currency,
      detail: `Inscription membre + acceptation Charte Open Hotel PMS`,
    });
    setTelemetry(updated);
  };

  if (!currentMember || !activeProject) {
    return (
      <AuthCharterModal
        lang={lang}
        members={members}
        onLogin={handleLogin}
        onLaunchDemo={() => {
          const sample = createCotonouProject('demo-hotel-example');
          sample.name = 'Hôtel Le Palmier — Démo Interactive';
          setDemoProject(sample);
          setIsDemoMode(true);
          setActiveTab('dashboard');
        }}
        onRegister={handleRegister}
      />
    );
  }

  // PMS Operations with automatic Audit Log
  const handleCreateGuest = (guestData: Omit<Guest, 'id' | 'loyaltyPoints'>): Guest => {
    const newGuest: Guest = { ...guestData, id: `g-${Date.now()}`, loyaltyPoints: 0 };
    updateActiveProject((p) => ({
      ...p,
      guests: [newGuest, ...p.guests],
      actionLog: logAction(p, 'reservation', 'Création fiche client', `${newGuest.firstName} ${newGuest.lastName}`),
    }));
    return newGuest;
  };

  const handleCreateReservation = (resData: Omit<Reservation, 'id' | 'reference'>) => {
    const resId = `res-${Date.now()}`;
    const ref = `OPMS-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRes: Reservation = { ...resData, id: resId, reference: ref };
    const nights = diffNights(resData.checkIn, resData.checkOut);
    const roomCharge = resData.nightlyRate * nights;
    const taxCharge = activeProject.config.billing.cityTaxPerNight * nights;
    const guest = activeProject.guests.find((g) => g.id === resData.guestId);

    const newFolio = {
      id: `fol-${Date.now()}`,
      reservationId: resId,
      guestId: resData.guestId,
      isClosed: false,
      items: [
        {
          id: `fi-${Date.now()}-1`,
          date: resData.checkIn,
          description: `Hébergement ${resData.roomType} (${nights} nuits)`,
          category: 'room' as FolioCategory,
          quantity: nights,
          unitPrice: resData.nightlyRate,
          payer: (resData.channel === 'Entreprise' ? 'company' : 'guest') as 'guest' | 'company',
        },
        ...(taxCharge > 0
          ? [
              {
                id: `fi-${Date.now()}-2`,
                date: resData.checkIn,
                description: `Taxe de séjour (${nights} nuits)`,
                category: 'tax' as FolioCategory,
                quantity: nights,
                unitPrice: activeProject.config.billing.cityTaxPerNight,
                payer: (resData.channel === 'Entreprise' ? 'company' : 'guest') as 'guest' | 'company',
              },
            ]
          : []),
      ],
      payments: [],
    };

    updateActiveProject((p) => ({
      ...p,
      reservations: [newRes, ...p.reservations],
      folios: [newFolio, ...p.folios],
      actionLog: logAction(
        p,
        'reservation',
        `Création réservation ${ref}`,
        `${guest?.firstName || ''} ${guest?.lastName || ''} • ${resData.roomType} • ${resData.checkIn} → ${resData.checkOut}`
      ),
    }));
    trackEvent('reservation_created', `Nouvelle réservation ${ref} (${nights} nuits)`, {
      revenue: roomCharge,
      rooms: 1,
    });
  };

  const handleUpdateReservation = (resId: string, patch: Partial<Reservation>) => {
    const res = activeProject.reservations.find((r) => r.id === resId);
    updateActiveProject((p) => ({
      ...p,
      reservations: p.reservations.map((r) => (r.id === resId ? { ...r, ...patch } : r)),
      actionLog: logAction(
        p,
        'reservation',
        `Modification réservation ${res?.reference || resId}`,
        JSON.stringify(patch)
      ),
    }));
  };

  const handleCheckIn = (resId: string, roomId: string) => {
    const res = activeProject.reservations.find((r) => r.id === resId);
    const rm = activeProject.rooms.find((r) => r.id === roomId);
    updateActiveProject((p) => ({
      ...p,
      reservations: p.reservations.map((r) =>
        r.id === resId ? { ...r, status: 'checked_in', roomId } : r
      ),
      rooms: p.rooms.map((x) => (x.id === roomId ? { ...x, status: 'occupied' } : x)),
      actionLog: logAction(p, 'front_desk', `Check-in ${res?.reference || ''}`, `Chambre ${rm?.number || roomId} occupée`),
    }));
    trackEvent('check_in', `Check-in effectué (${res?.reference || resId})`);
  };

  const handleCheckOut = (resId: string) => {
    const res = activeProject.reservations.find((r) => r.id === resId);
    const rm = activeProject.rooms.find((r) => r.id === res?.roomId);
    updateActiveProject((p) => ({
      ...p,
      reservations: p.reservations.map((r) =>
        r.id === resId ? { ...r, status: 'checked_out' } : r
      ),
      rooms: p.rooms.map((x) => (x.id === res?.roomId ? { ...x, status: 'dirty' } : x)),
      folios: p.folios.map((f) => (f.reservationId === resId ? { ...f, isClosed: true } : f)),
      actionLog: logAction(p, 'front_desk', `Check-out ${res?.reference || ''}`, `Chambre ${rm?.number || ''} passée en À nettoyer`),
    }));
    trackEvent('check_out', `Check-out effectué (${res?.reference || resId})`);
  };

  const handleAddFolioItem = (
    resId: string,
    item: { description: string; category: FolioCategory; quantity: number; unitPrice: number; payer: 'guest' | 'company' }
  ) => {
    const res = activeProject.reservations.find((r) => r.id === resId);
    updateActiveProject((p) => ({
      ...p,
      folios: p.folios.map((f) =>
        f.reservationId === resId
          ? { ...f, items: [...f.items, { id: `fi-${Date.now()}`, date: p.simulatedDate, ...item }] }
          : f
      ),
      actionLog: logAction(
        p,
        'billing',
        `Ajout folio (${res?.reference || ''})`,
        `${item.description} • ${item.quantity} × ${item.unitPrice} (${item.payer})`
      ),
    }));
    if (item.unitPrice > 0) {
      trackEvent('item_sold', `${item.description} ajouté au folio`, {
        revenue: item.quantity * item.unitPrice,
        items: item.quantity,
      });
    }
  };

  const handleToggleItemPayer = (resId: string, itemId: string) => {
    updateActiveProject((p) => ({
      ...p,
      folios: p.folios.map((f) =>
        f.reservationId === resId
          ? {
              ...f,
              items: f.items.map((i) =>
                i.id === itemId ? { ...i, payer: i.payer === 'guest' ? 'company' : 'guest' } : i
              ),
            }
          : f
      ),
      actionLog: logAction(p, 'billing', 'Modification payeur (Facture scindée)', `Ligne ${itemId}`),
    }));
  };

  const handleAddPayment = (
    resId: string,
    payment: { method: PaymentMethod; amount: number; payer: 'guest' | 'company' }
  ) => {
    const res = activeProject.reservations.find((r) => r.id === resId);
    updateActiveProject((p) => ({
      ...p,
      folios: p.folios.map((f) =>
        f.reservationId === resId
          ? { ...f, payments: [...f.payments, { id: `pay-${Date.now()}`, date: p.simulatedDate, ...payment }] }
          : f
      ),
      actionLog: logAction(
        p,
        'billing',
        `Encaissement (${res?.reference || ''})`,
        `${payment.amount} via ${payment.method.toUpperCase()} (${payment.payer})`
      ),
    }));
  };

  const handleRunNightAudit = () => {
    const nextDate = addDays(activeProject.simulatedDate, 1);
    const activeRooms = activeProject.rooms.filter((r) => r.status !== 'out_of_order');
    const occ = activeProject.rooms.filter((r) => r.status === 'occupied').length;
    const occRate = activeRooms.length ? Math.round((occ / activeRooms.length) * 100) : 0;
    const roomRev = activeProject.reservations
      .filter((r) => r.status === 'checked_in')
      .reduce((s, r) => s + r.nightlyRate, 0);
    const adr = occ ? Math.round(roomRev / occ) : 0;
    const revpar = activeRooms.length ? Math.round(roomRev / activeRooms.length) : 0;

    updateActiveProject((p) => ({
      ...p,
      simulatedDate: nextDate,
      nightAudits: [
        {
          id: `na-${Date.now()}`,
          date: p.simulatedDate,
          roomRevenue: roomRev,
          extrasRevenue: 0,
          taxesCollected: Math.round(roomRev * (p.config.billing.vatRate / 100)),
          discrepancy: 0,
          occupancyRate: occRate,
          adr,
          revpar,
          closedBy: currentMember.name,
        },
        ...p.nightAudits,
      ],
      actionLog: logAction(p, 'billing', `Night Audit clôturé (${p.simulatedDate})`, `Occupation ${occRate}% • Passage au ${nextDate}`),
    }));
    trackEvent('night_audit', `Night Audit clôturé pour ${activeProject.simulatedDate}`, { revenue: roomRev });
  };

  const handleUpdateRoomStatus = (roomId: string, status: RoomStatus) => {
    const rm = activeProject.rooms.find((r) => r.id === roomId);
    updateActiveProject((p) => ({
      ...p,
      rooms: p.rooms.map((r) => (r.id === roomId ? { ...r, status } : r)),
      actionLog: logAction(p, 'housekeeping', `Statut Chambre ${rm?.number || ''}`, `Passée en "${status}"`),
    }));
  };

  const handleAddMaintenanceTicket = (roomId: string, title: string, priority: 'low' | 'medium' | 'high') => {
    const rm = activeProject.rooms.find((r) => r.id === roomId);
    updateActiveProject((p) => ({
      ...p,
      rooms: priority === 'high' ? p.rooms.map((r) => (r.id === roomId ? { ...r, status: 'out_of_order' } : r)) : p.rooms,
      maintenanceTickets: [
        {
          id: `mt-${Date.now()}`,
          roomId,
          roomNumber: rm?.number || '?',
          title,
          priority,
          status: 'open',
          reportedAt: p.simulatedDate,
        },
        ...p.maintenanceTickets,
      ],
      actionLog: logAction(p, 'housekeeping', `Ticket Maintenance Ch. ${rm?.number || ''}`, `${title} (${priority})`),
    }));
  };

  const handleResolveTicket = (ticketId: string) => {
    const tkt = activeProject.maintenanceTickets.find((x) => x.id === ticketId);
    updateActiveProject((p) => ({
      ...p,
      maintenanceTickets: p.maintenanceTickets.map((x) => (x.id === ticketId ? { ...x, status: 'resolved' } : x)),
      rooms: tkt ? p.rooms.map((r) => (r.id === tkt.roomId && r.status === 'out_of_order' ? { ...r, status: 'dirty' } : r)) : p.rooms,
      actionLog: logAction(p, 'housekeeping', `Ticket résolu Ch. ${tkt?.roomNumber || ''}`, tkt?.title || ''),
    }));
  };

  const handleRestockItem = (itemId: string, qty: number) => {
    const item = activeProject.catalog.find((c) => c.id === itemId);
    updateActiveProject((p) => ({
      ...p,
      catalog: p.catalog.map((c) => (c.id === itemId ? { ...c, stockQty: c.stockQty + qty } : c)),
      actionLog: logAction(p, 'inventory', `Réapprovisionnement stock`, `+${qty} × ${item?.name || itemId}`),
    }));
  };

  const handleUpdateConfig = (newConfig: HotelConfig) => {
    updateActiveProject((p) => {
      const roomsChanged = newConfig.totalRooms !== p.rooms.length || newConfig.floors !== p.config.floors;
      return {
        ...p,
        name: newConfig.hotelName,
        config: newConfig,
        rooms: roomsChanged ? buildRooms(newConfig.totalRooms, newConfig.floors, newConfig.currency) : p.rooms,
        actionLog: logAction(p, 'config', 'Mise à jour paramétrage hôtel', `${newConfig.hotelName} (${newConfig.totalRooms} ch., ${newConfig.currency})`),
      };
    });
    trackEvent('module_toggled', `Paramétrage mis à jour (${newConfig.totalRooms} ch., ${newConfig.currency})`);
  };

  const handleSwitchProject = (projectId: string) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === currentMember.id ? { ...m, activeProjectId: projectId } : m))
    );
  };

  const handleCreateConfiguredProject = (
    config: HotelConfig,
    roomBreakdown?: Partial<Record<RoomType, number>>
  ) => {
    const np = createBlankProject(
      `proj-${Date.now()}`,
      config.hotelName,
      currentMember.name,
      currentMember.email
    );
    np.needsSetup = false;
    np.config = { ...config, packages: [] };

    if (roomBreakdown && Object.values(roomBreakdown).some((n) => (n || 0) > 0)) {
      const built: Room[] = [];
      let idx = 0;
      const rates = config.currency === 'FCFA'
        ? { Simple: 35000, Double: 50000, Triple: 65000, Standard: 45000, Supérieure: 65000, Deluxe: 85000, Silver: 75000, Gold: 110000, Suite: 135000, Familiale: 95000 }
        : { Simple: 75, Double: 105, Triple: 135, Standard: 95, Supérieure: 130, Deluxe: 175, Silver: 150, Gold: 220, Suite: 280, Familiale: 195 };
      for (const [typeKey, count] of Object.entries(roomBreakdown)) {
        const rt = typeKey as RoomType;
        for (let c = 0; c < (count || 0); c++) {
          idx += 1;
          const floor = Math.min(config.floors, Math.ceil(idx / Math.max(1, Math.ceil(config.totalRooms / config.floors))));
          const num = `${floor}${String(idx).padStart(2, '0')}`;
          built.push({
            id: `room-${Date.now()}-${idx}`,
            number: num,
            floor,
            type: rt,
            baseRate: rates[rt] || 50000,
            maxGuests: rt === 'Triple' ? 3 : rt === 'Simple' ? 1 : rt === 'Suite' ? 4 : 2,
            singleBeds: rt === 'Simple' ? 1 : rt === 'Triple' ? 1 : 0,
            doubleBeds: rt === 'Simple' ? 0 : 1,
            amenities: ['Douche', 'Climatisation', 'Wi-Fi'],
            status: 'available',
          });
        }
      }
      np.rooms = built;
      np.config.totalRooms = built.length;
    } else {
      np.rooms = buildRooms(config.totalRooms, config.floors, config.currency);
    }

    // New projects start with empty CRM & empty POS catalog so the user builds their own
    np.guests = [];
    np.catalog = [];
    np.reservations = [];
    np.folios = [];
    np.staff = [];
    np.collaborators = [];
    np.maintenanceTickets = [];
    np.lostAndFound = [];
    np.nightAudits = [];
    np.actionLog = [
      {
        id: `act-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorName: currentMember.name,
        actorEmail: currentMember.email,
        category: 'config',
        action: 'Création & paramétrage initial du projet',
        details: `${config.hotelName} • ${np.rooms.length} chambres • ${config.currency}`,
      },
    ];
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== currentMember.id) return m;
        const cleaned = m.projects.filter((p) => !p.needsSetup);
        return { ...m, projects: [np, ...cleaned], activeProjectId: np.id };
      })
    );
    trackEvent('project_created', `Nouvel hôtel configuré : ${config.hotelName} (${np.rooms.length} ch.)`);
  };

  const handleDuplicateProject = (projectId: string) => {
    const src = currentMember.projects.find((p) => p.id === projectId);
    if (!src) return;
    const copy: HotelProject = {
      ...JSON.parse(JSON.stringify(src)),
      id: `proj-${Date.now()}`,
      name: `${src.name} (Copie)`,
      createdAt: new Date().toISOString(),
    };
    setMembers((prev) =>
      prev.map((m) =>
        m.id === currentMember.id ? { ...m, projects: [copy, ...m.projects], activeProjectId: copy.id } : m
      )
    );
  };

  const handleImportProject = (proj: HotelProject) => {
    const imported: HotelProject = { ...proj, id: `proj-${Date.now()}` };
    setMembers((prev) =>
      prev.map((m) =>
        m.id === currentMember.id ? { ...m, projects: [imported, ...m.projects], activeProjectId: imported.id } : m
      )
    );
  };

  const handleDeleteProject = (projectId: string) => {
    if (!currentMember) return;
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== currentMember.id) return m;
        const remaining = m.projects.filter((p) => p.id !== projectId);
        if (remaining.length === 0) {
          const fallback = createBlankProject(
            `proj-${Date.now()}`,
            'Nouvel Hôtel',
            currentMember.name,
            currentMember.email
          );
          return {
            ...m,
            projects: [fallback],
            activeProjectId: fallback.id,
          };
        }
        return {
          ...m,
          projects: remaining,
          activeProjectId: m.activeProjectId === projectId ? remaining[0].id : m.activeProjectId,
        };
      })
    );
  };

  const handleResetCurrentProject = () => {
    const fresh = createBlankProject(
      activeProject.id,
      activeProject.name,
      currentMember.name,
      currentMember.email
    );
    updateActiveProject(() => fresh);
  };

  const handleEnrollCollaborator = async (
    collab: Omit<ProjectCollaborator, 'addedAt'> & { initialPassword?: string }
  ): Promise<string | null> => {
    const cleanEmail = collab.email.trim().toLowerCase();
    const existingMember = members.find((m) => m.email.toLowerCase() === cleanEmail);

    if (!existingMember) {
      if (!collab.initialPassword) {
        return 'Ce membre n’a pas encore de compte : veuillez saisir un mot de passe initial (8+ car., Maj, Chiffre, Spécial).';
      }
      const pwdErr = validatePasswordStrength(collab.initialPassword);
      if (pwdErr) return pwdErr;

      const pwdHash = await hashPassword(cleanEmail, collab.initialPassword);
      const enrolledMember: MemberAccount = {
        id: `mem-${Date.now()}`,
        email: cleanEmail,
        passwordHash: pwdHash,
        name: collab.name,
        organization: activeProject.config.hotelName,
        role: 'member',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        charterAccepted: true,
        charterAcceptedAt: new Date().toISOString(),
        activeProjectId: activeProject.id,
        projects: [],
      };
      setMembers((prev) => [...prev, enrolledMember]);
    }

    const { initialPassword: _omit, ...collabRecord } = collab;
    updateActiveProject((p) => {
      const withoutOld = (p.collaborators || []).filter(
        (c) => c.email.toLowerCase() !== cleanEmail
      );
      return {
        ...p,
        collaborators: [...withoutOld, { ...collabRecord, email: cleanEmail, addedAt: new Date().toISOString() }],
        actionLog: logAction(
          p,
          'team',
          `Inscription & accès employé`,
          `${collab.name} (${cleanEmail} - ${collab.role}, ${(collab.permissions || []).length} modules)`
        ),
      };
    });
    return null;
  };

  const handleRemoveCollaborator = (email: string) => {
    updateActiveProject((p) => ({
      ...p,
      collaborators: (p.collaborators || []).filter((c) => c.email !== email),
      actionLog: logAction(p, 'team', `Retrait collaborateur`, email),
    }));
  };

  const activeScenario = PEDAGOGICAL_SCENARIOS.find((s) => s.id === activeProject.pedagogy.activeScenarioId);

  const rawNavGroups: { title: string; items: { id: string; label: string; icon: typeof LayoutDashboard }[] }[] = [
    {
      title: 'Opérations',
      items: [
        { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
        { id: 'planning', label: 'Timeline (Planning)', icon: CalendarRange },
        { id: 'frontDesk', label: 'Reservations & Front Desk', icon: LogIn },
        { id: 'crm', label: 'CRM Clients & Profils', icon: Users },
        ...(activeProject.config.modules.housekeepingMode !== 'disabled'
          ? [{ id: 'housekeeping', label: 'Housekeeping & Maintenance', icon: Sparkles }]
          : []),
      ],
    },
    {
      title: 'Finance & POS',
      items: [
        { id: 'billing', label: 'Billing & Accounting', icon: Receipt },
        ...(activeProject.config.modules.inventory || activeProject.config.modules.barAndFood || activeProject.config.modules.roomService
          ? [{ id: 'inventory', label: 'POS & Inventory', icon: Package }]
          : []),
      ],
    },
    {
      title: 'Pilotage',
      items: [
        { id: 'memberStats', label: t.memberStats, icon: BarChart2 },
        { id: 'reports', label: t.reports, icon: BarChart3 },
      ],
    },
    {
      title: 'Configuration & Équipe',
      items: [
        { id: 'configurator', label: 'Marketplace / Modules', icon: Sliders },
        { id: 'projects', label: t.projects, icon: FolderKanban },
        ...(isProjectOwner ? [{ id: 'staff', label: 'Gestion du Personnel', icon: Users }] : []),
        { id: 'auditLog', label: 'Historique Actions', icon: History },
      ],
    },
    {
      title: 'Formation',
      items: [
        { id: 'pedagogy', label: t.pedagogy, icon: GraduationCap },
        ...(currentMember.role === 'admin' ? [{ id: 'admin', label: t.adminSpace, icon: ShieldAlert }] : []),
      ],
    },
  ];

  const navGroups = rawNavGroups
    .map((grp) => ({
      ...grp,
      items: allowedFeatures
        ? grp.items.filter((item) => allowedFeatures.includes(item.id))
        : grp.items,
    }))
    .filter((grp) => grp.items.length > 0);

  const searchMatches = searchQuery.trim()
    ? activeProject.reservations.filter((r) => {
        const g = activeProject.guests.find((x) => x.id === r.guestId);
        const q = searchQuery.toLowerCase();
        return (
          r.reference.toLowerCase().includes(q) ||
          g?.firstName.toLowerCase().includes(q) ||
          g?.lastName.toLowerCase().includes(q)
        );
      })
    : [];

  return (
    <div className="min-h-screen flex flex-col mesh-bg text-slate-900">
      {/* GLASSMORPHIC TOP COMMAND BAR (64px) */}
      <header className="no-print h-16 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-3 sticky top-0 z-40 shadow-2xs">
        {/* Left: Hamburger + Brand + Property Switcher */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <OpenHotelPmsLogo size="sm" />

          <div className="hidden sm:block h-5 w-px bg-slate-200 mx-1" />

          {/* Property Switcher directly in Top Bar (own + shared projects) */}
          <select
            value={activeProject.id}
            onChange={(e) => handleSwitchProject(e.target.value)}
            className="hidden sm:block max-w-[200px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/70 text-xs font-semibold text-slate-800 border border-transparent focus:border-indigo-500 focus:outline-none truncate"
            title="Changer d'hôtel / projet"
          >
            {accessibleProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.config.hotelName} ({p.config.currency})
              </option>
            ))}
          </select>
        </div>

        {/* Center: Global Commander Search (Ctrl+K) */}
        <div className="relative flex-1 max-w-md hidden md:block">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
          <input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={lang === 'fr' ? 'Rechercher client, réf...' : 'Search guest, ref...'}
            className="w-full pl-9 pr-16 py-1.5 rounded-lg bg-slate-100 border border-transparent focus:bg-white focus:border-indigo-500 text-xs focus:outline-none transition"
          />
          <kbd className="absolute right-2.5 top-1.5 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-400">
            Ctrl+K
          </kbd>
          {searchMatches.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 divide-y text-xs">
              {searchMatches.slice(0, 6).map((r) => {
                const g = activeProject.guests.find((x) => x.id === r.guestId);
                return (
                  <button
                    key={r.id}
                    onClick={() => {
                      setSelectedResId(r.id);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-3 py-2.5 hover:bg-indigo-50 flex justify-between"
                  >
                    <span className="font-semibold text-slate-900">
                      {g?.firstName} {g?.lastName}
                    </span>
                    <span className="text-slate-400">{r.reference} • {r.checkIn}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Quick Create, Guest Portal, Auto-Save, Clock, Lang, Profile */}
        <div className="flex items-center gap-2 text-xs">
          {activeProject.config.modules.onlineCheckIn && (
            <button
              onClick={() => setShowGuestPortal(true)}
              className="hidden sm:flex px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold items-center gap-1"
              title="Simuler le portail Client Online Check-in"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Guest Portal</span>
            </button>
          )}
          <button
            onClick={() => setActiveTab('planning')}
            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1 shadow-2xs"
            title="Accès rapide Timeline & Réservation"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Réserver</span>
          </button>

          <div
            className="hidden xl:flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 font-medium text-[11px]"
            title="Sauvegarde automatique à l'instant T"
          >
            {cloudSynced ? <Cloud className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
            <span>{lastSavedTime}</span>
          </div>

          <button
            type="button"
            onClick={() => updateActiveProject((p) => ({ ...p, simulatedDate: getTodayDateStr() }))}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 font-semibold transition"
            title="Cliquer pour synchroniser sur la date réelle du jour"
          >
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            <span>{activeProject.simulatedDate}</span>
          </button>

          <button
            onClick={handleRunNightAudit}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1"
            title="Night Audit (+1 Jour)"
          >
            <Moon className="w-3 h-3 text-amber-400" />
            <span className="hidden sm:inline">+1J</span>
          </button>

          <button
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            className="px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-bold flex items-center gap-1"
          >
            <Globe className="w-3.5 h-3.5" /> {lang.toUpperCase()}
          </button>

          <button
            onClick={() => setShowOnboarding(true)}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600"
            title="Guide d'utilisation OpenHotelPMS"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              if (isDemoMode) {
                setIsDemoMode(false);
                setDemoProject(null);
              } else {
                setCurrentMemberId(null);
              }
            }}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-600"
            title={isDemoMode ? 'Quitter la Démo' : t.logout}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 relative">
        {/* LIGHT GLASSMORPHIC LEFT NAVIGATION RAIL (Sticky + Larger font text-sm) */}
        <aside
          className={`no-print ${
            mobileMenuOpen ? 'fixed inset-y-16 left-0 z-40 flex shadow-2xl w-68' : 'hidden lg:flex lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]'
          } ${sidebarCollapsed ? 'lg:w-18' : 'lg:w-68'} bg-white/85 backdrop-blur-2xl text-slate-700 flex-col shrink-0 border-r border-slate-200/80 transition-all`}
        >
          <div className="hidden lg:flex justify-end px-3 pt-2.5">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
              title={sidebarCollapsed ? 'Déplier le menu' : 'Replier en icônes'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 px-3 py-2 space-y-4 overflow-y-auto">
            {navGroups.map((group) => (
              <div key={group.title} className="space-y-1">
                {!sidebarCollapsed && (
                  <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {group.title}
                  </div>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      title={item.label}
                      className={`w-full flex items-center ${
                        sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                      } py-2.5 rounded-xl text-sm font-semibold transition ${
                        active
                          ? 'bg-gradient-to-r from-blue-600 to-emerald-500 text-white shadow-md shadow-blue-500/20'
                          : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <div className="p-3.5 border-t border-slate-200/80 text-xs space-y-1 bg-slate-50/70">
              <div className="font-bold text-slate-900 truncate">{currentMember.name}</div>
              <div className="text-slate-500 truncate">{currentMember.organization}</div>
              <div className="text-emerald-600 font-semibold pt-0.5">
                {activeProject.pedagogy.mode === 'live'
                  ? 'Mode Hôtel Réel'
                  : `Mode ${activeProject.pedagogy.mode} • ${activeProject.pedagogy.score} pts`}
              </div>
            </div>
          )}
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {activeScenario && activeProject.pedagogy.mode === 'learning' && activeTab !== 'pedagogy' && (
            <div className="no-print bg-indigo-50 border-b border-indigo-200 px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-indigo-900">Exercice actif (Niv. {activeScenario.level}) :</span>{' '}
                <span className="text-indigo-800">{lang === 'fr' ? activeScenario.titleFr : activeScenario.titleEn}</span>
              </div>
              <button
                onClick={() => setActiveTab('pedagogy')}
                className="font-bold text-indigo-700 hover:underline shrink-0"
              >
                Voir les étapes →
              </button>
            </div>
          )}

          <main className="flex-1 p-3 sm:p-5 lg:p-6 pb-20 sm:pb-6 max-w-7xl w-full mx-auto">
            {activeTab === 'dashboard' && (
              <DashboardView
                project={activeProject}
                lang={lang}
                onNavigate={setActiveTab}
                onSelectReservation={setSelectedResId}
              />
            )}
            {activeTab === 'planning' && (
              <TimelinePlanningView
                project={activeProject}
                lang={lang}
                onSelectReservation={setSelectedResId}
                onCreateGuest={handleCreateGuest}
                onCreateReservation={handleCreateReservation}
                onMoveReservationRoom={(resId, newRoomId) => {
                  const res = activeProject.reservations.find((r) => r.id === resId);
                  const rm = activeProject.rooms.find((r) => r.id === newRoomId);
                  updateActiveProject((p) => ({
                    ...p,
                    reservations: p.reservations.map((r) =>
                      r.id === resId ? { ...r, roomId: newRoomId } : r
                    ),
                    actionLog: logAction(
                      p,
                      'reservation',
                      `Déplacement Timeline (${res?.reference || resId})`,
                      `Assignée à la chambre ${rm?.number || newRoomId}`
                    ),
                  }));
                }}
              />
            )}
            {(activeTab === 'frontDesk' || activeTab === 'billing') && (
              <FrontDeskBillingView
                mode={activeTab}
                project={activeProject}
                lang={lang}
                onSelectReservation={setSelectedResId}
                onRunNightAudit={handleRunNightAudit}
              />
            )}
            {activeTab === 'crm' && (
              <GuestCrmView
                project={activeProject}
                lang={lang}
                actorName={currentMember.name}
                onCreateGuest={handleCreateGuest}
                onUpdateGuest={(guestId, patch) =>
                  updateActiveProject((p) => ({
                    ...p,
                    guests: p.guests.map((g) => (g.id === guestId ? { ...g, ...patch } : g)),
                  }))
                }
                onSelectReservation={setSelectedResId}
              />
            )}
            {(activeTab === 'housekeeping' || activeTab === 'inventory') && (
              <HousekeepingInventoryView
                mode={activeTab}
                project={activeProject}
                lang={lang}
                onUpdateRoomStatus={handleUpdateRoomStatus}
                onUpdateRoomDetails={(roomId, patch) =>
                  updateActiveProject((p) => ({
                    ...p,
                    rooms: p.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
                    actionLog: logAction(p, 'housekeeping', `Modification chambre ${roomId}`, JSON.stringify(patch)),
                  }))
                }
                onAddMaintenanceTicket={handleAddMaintenanceTicket}
                onResolveTicket={handleResolveTicket}
                onRestockItem={handleRestockItem}
                onRecordDirectSale={(itemId) => {
                  const item = activeProject.catalog.find((c) => c.id === itemId);
                  if (!item) return;
                  updateActiveProject((p) => ({
                    ...p,
                    catalog: p.catalog.map((c) =>
                      c.id === itemId
                        ? { ...c, stockQty: Math.max(0, c.stockQty - 1), soldCount: c.soldCount + 1 }
                        : c
                    ),
                    actionLog: logAction(p, 'inventory', 'Vente directe POS', `${item.name} (${item.unitPrice} ${p.config.currency})`),
                  }));
                  trackEvent('item_sold', `Vente directe POS : ${item.name}`, {
                    revenue: item.unitPrice,
                    items: 1,
                  });
                }}
                onUpdateCatalog={(catalog: CatalogItem[]) =>
                  updateActiveProject((p) => ({
                    ...p,
                    catalog,
                    actionLog: logAction(p, 'inventory', 'Mise à jour POS / Catalogue', `${catalog.length} articles`),
                  }))
                }
                onChangeCurrency={(currency: CurrencyCode) =>
                  updateActiveProject((p) => ({
                    ...p,
                    config: { ...p.config, currency },
                    actionLog: logAction(p, 'config', 'Changement de devise (POS)', currency),
                  }))
                }
              />
            )}
            {(activeTab === 'configurator' || activeTab === 'projects') && (
              <ConfiguratorProjectsView
                mode={activeTab}
                project={activeProject}
                projects={currentMember.projects}
                lang={lang}
                onUpdateConfig={handleUpdateConfig}
                onUpdateRooms={(rooms: Room[]) =>
                  updateActiveProject((p) => ({
                    ...p,
                    rooms,
                    config: { ...p.config, totalRooms: rooms.length },
                    actionLog: logAction(p, 'config', 'Mise à jour des chambres & équipements', `${rooms.length} chambres configurées`),
                  }))
                }
                onUpdateCatalog={(catalog: CatalogItem[]) =>
                  updateActiveProject((p) => ({
                    ...p,
                    catalog,
                    actionLog: logAction(p, 'config', 'Mise à jour carte Bar / Room Service', `${catalog.length} articles`),
                  }))
                }
                onSwitchProject={handleSwitchProject}
                onCreateConfiguredProject={handleCreateConfiguredProject}
                onDuplicateProject={handleDuplicateProject}
                onDeleteProject={handleDeleteProject}
                onImportProject={handleImportProject}
                onResetCurrentProject={handleResetCurrentProject}
              />
            )}
            {(activeTab === 'pedagogy' || activeTab === 'reports') && (
              <PedagogyReportsView
                mode={activeTab}
                project={activeProject}
                lang={lang}
                onStartScenario={(scId, targetTab) => {
                  updateActiveProject((p) => ({
                    ...p,
                    pedagogy: { ...p.pedagogy, activeScenarioId: scId },
                  }));
                  setActiveTab(targetTab);
                }}
                onCompleteScenario={(scId, points) => {
                  updateActiveProject((p) => ({
                    ...p,
                    pedagogy: {
                      ...p.pedagogy,
                      score: p.pedagogy.score + points,
                      completedScenarios: Array.from(new Set([...p.pedagogy.completedScenarios, scId])),
                    },
                  }));
                }}
                onSubmitQuiz={(lvl, score) => {
                  updateActiveProject((p) => ({
                    ...p,
                    pedagogy: {
                      ...p.pedagogy,
                      score: p.pedagogy.score + 50,
                      quizScores: { ...p.pedagogy.quizScores, [lvl]: score },
                    },
                  }));
                }}
                onChangeMode={(m: PedagogicalMode) => {
                  updateActiveProject((p) => ({
                    ...p,
                    pedagogy: { ...p.pedagogy, mode: m },
                  }));
                }}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'memberStats' && (
              <MemberStatsView
                activeProject={activeProject}
                allProjects={currentMember.projects}
                lang={lang}
              />
            )}
            {activeTab === 'staff' && (
              <StaffManagementView
                project={activeProject}
                lang={lang}
                isOwner={isProjectOwner}
                onAddStaff={async (staffData, initialPassword) => {
                  const staffId = `st-${Date.now()}`;
                  if (staffData.hasAccount && staffData.email) {
                    const err = await handleEnrollCollaborator({
                      name: staffData.name,
                      email: staffData.email,
                      role:
                        staffData.department === 'housekeeping'
                          ? 'housekeeping'
                          : staffData.department === 'accounting'
                          ? 'accounting'
                          : staffData.department === 'manager'
                          ? 'manager'
                          : 'reception',
                      permissions: staffData.permissions,
                      initialPassword,
                    });
                    if (err) return err;
                  }
                  const newStaff: StaffMember = {
                    ...staffData,
                    id: staffId,
                    addedAt: new Date().toISOString(),
                  };
                  updateActiveProject((p) => ({
                    ...p,
                    staff: [...(p.staff || []), newStaff],
                    actionLog: logAction(p, 'team', 'Ajout personnel', `${newStaff.name} (${newStaff.department})`),
                  }));
                  return null;
                }}
                onUpdateStaffPermissions={(staffId, permissions) => {
                  const target = (activeProject.staff || []).find((s) => s.id === staffId);
                  updateActiveProject((p) => ({
                    ...p,
                    staff: (p.staff || []).map((s) => (s.id === staffId ? { ...s, permissions } : s)),
                    collaborators: target?.email
                      ? (p.collaborators || []).map((c) =>
                          c.email.toLowerCase() === target.email?.toLowerCase() ? { ...c, permissions } : c
                        )
                      : p.collaborators,
                    actionLog: logAction(p, 'team', 'Mise à jour accès personnel', `${target?.name || staffId}`),
                  }));
                }}
                onDeleteStaff={(staffId) => {
                  const target = (activeProject.staff || []).find((s) => s.id === staffId);
                  updateActiveProject((p) => ({
                    ...p,
                    staff: (p.staff || []).filter((s) => s.id !== staffId),
                    collaborators: target?.email
                      ? (p.collaborators || []).filter((c) => c.email.toLowerCase() !== target.email?.toLowerCase())
                      : p.collaborators,
                    actionLog: logAction(p, 'team', 'Suppression personnel', `${target?.name || staffId}`),
                  }));
                }}
              />
            )}
            {activeTab === 'auditLog' && (
              <AuditLogTeamView
                project={activeProject}
                lang={lang}
                isOwner={isProjectOwner}
                onEnrollCollaborator={handleEnrollCollaborator}
                onUpdateCollaboratorPermissions={(email, permissions) =>
                  updateActiveProject((p) => ({
                    ...p,
                    collaborators: (p.collaborators || []).map((c) =>
                      c.email.toLowerCase() === email.toLowerCase() ? { ...c, permissions } : c
                    ),
                    actionLog: logAction(p, 'team', 'Modification accès employé', `${email} (${permissions.length} modules)`),
                  }))
                }
                onRemoveCollaborator={handleRemoveCollaborator}
              />
            )}
            {activeTab === 'admin' && currentMember.role === 'admin' && (
              <AdminSpaceView
                lang={lang}
                currentAdminId={currentMember.id}
                members={members}
                telemetry={telemetry}
                siteVisits={siteVisits}
                onToggleMemberStatus={(memberId) =>
                  setMembers((prev) =>
                    prev.map((m) =>
                      m.id === memberId
                        ? { ...m, status: m.status === 'active' ? 'suspended' : 'active' }
                        : m
                    )
                  )
                }
                onChangeMemberRole={(memberId, role: UserRole) =>
                  setMembers((prev) =>
                    prev.map((m) => (m.id === memberId ? { ...m, role } : m))
                  )
                }
                onDeleteMember={(memberId) =>
                  setMembers((prev) => prev.filter((m) => m.id !== memberId))
                }
              />
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Quick Navigation (Smartphones) */}
      <nav className="no-print sm:hidden fixed bottom-0 inset-x-0 bg-white/80 backdrop-blur-xl border-t border-white/60 z-30 flex items-center justify-around py-1.5 text-[10px] font-semibold text-slate-600">
        {[
          { id: 'dashboard', label: 'Accueil', icon: LayoutDashboard },
          { id: 'planning', label: 'Timeline', icon: CalendarRange },
          { id: 'frontDesk', label: 'Réception', icon: LogIn },
          { id: 'billing', label: 'Caisse', icon: Receipt },
          { id: 'memberStats', label: 'Stats', icon: BarChart2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg ${
                active ? 'text-indigo-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Interactive Demo Walkthrough Overlay (Ghost Cursor + Live Typing per Tab) */}
      {isDemoMode && (
        <DemoWalkthroughOverlay
          activeTab={activeTab}
          onExitDemo={() => {
            setIsDemoMode(false);
            setDemoProject(null);
            setActiveTab('dashboard');
          }}
        />
      )}

      {/* First-Login Welcome Onboarding Guide */}
      {showOnboarding && (
        <WelcomeOnboardingModal
          memberName={currentMember.name}
          onClose={() => {
            setShowOnboarding(false);
            setMembers((prev) =>
              prev.map((m) =>
                m.id === currentMember.id ? { ...m, hasSeenOnboarding: true } : m
              )
            );
          }}
          onGoToProjects={() => setActiveTab('projects')}
        />
      )}

      {/* Guest Portal / Online Check-in Simulator */}
      {showGuestPortal && (
        <GuestPortalModal
          project={activeProject}
          onClose={() => setShowGuestPortal(false)}
          onCompleteOnlineCheckIn={(resId, hkChoice, idNum) => {
            const res = activeProject.reservations.find((r) => r.id === resId);
            updateActiveProject((p) => ({
              ...p,
              reservations: p.reservations.map((r) =>
                r.id === resId ? { ...r, housekeepingChoice: hkChoice } : r
              ),
              guests: p.guests.map((g) =>
                g.id === res?.guestId && idNum ? { ...g, idNumber: idNum } : g
              ),
              actionLog: logAction(
                p,
                'front_desk',
                `Self Check-in en ligne (${res?.reference || resId})`,
                `Fiche signée • Ménage : ${hkChoice}`
              ),
            }));
          }}
        />
      )}

      {/* Smart Detail Slide-Out Drawer */}
      {selectedResId && (
        <ReservationDrawer
          project={activeProject}
          reservationId={selectedResId}
          lang={lang}
          onClose={() => setSelectedResId(null)}
          onUpdateReservation={handleUpdateReservation}
          onDeleteReservation={(resId) => {
            const target = activeProject.reservations.find((r) => r.id === resId);
            updateActiveProject((p) => ({
              ...p,
              reservations: p.reservations.filter((r) => r.id !== resId),
              folios: p.folios.filter((f) => f.reservationId !== resId),
              rooms:
                target?.status === 'checked_in' && target.roomId
                  ? p.rooms.map((rm) => (rm.id === target.roomId ? { ...rm, status: 'available' } : rm))
                  : p.rooms,
              actionLog: logAction(
                p,
                'reservation',
                `Suppression réservation ${target?.reference || resId}`,
                `Réservation et folio associés supprimés`
              ),
            }));
          }}
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
          onAddFolioItem={handleAddFolioItem}
          onToggleItemPayer={handleToggleItemPayer}
          onAddPayment={handleAddPayment}
        />
      )}
    </div>
  );
}

export default App;
