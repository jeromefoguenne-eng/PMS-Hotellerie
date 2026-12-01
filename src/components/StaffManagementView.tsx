import React, { useState } from 'react';
import { Users, UserPlus, Trash2, ShieldCheck, Lock } from 'lucide-react';
import type { HotelProject, Language, ProjectCollaborator, StaffMember } from '../types/pms';
import { FEATURE_PERMISSIONS, ROLE_DEFAULT_PERMISSIONS } from './AuditLogTeamView';

interface StaffManagementViewProps {
  project: HotelProject;
  lang: Language;
  isOwner: boolean;
  onAddStaff: (
    staff: Omit<StaffMember, 'id' | 'addedAt'>,
    initialPassword?: string
  ) => Promise<string | null>;
  onUpdateStaffPermissions: (staffId: string, permissions: string[]) => void;
  onDeleteStaff: (staffId: string) => void;
}

const DEPT_LABELS: Record<StaffMember['department'], string> = {
  housekeeping: 'Gouvernance / Ménage',
  reception: 'Réception',
  spa: 'Spa & Soins',
  fb: 'Bar & Restauration',
  accounting: 'Comptabilité',
  manager: 'Direction / Manager',
};

const DEPT_TO_ROLE: Record<StaffMember['department'], ProjectCollaborator['role']> = {
  housekeeping: 'housekeeping',
  reception: 'reception',
  spa: 'reception',
  fb: 'reception',
  accounting: 'accounting',
  manager: 'manager',
};

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({
  project,
  lang,
  isOwner,
  onAddStaff,
  onUpdateStaffPermissions,
  onDeleteStaff,
}) => {
  const [name, setName] = useState('');
  const [dept, setDept] = useState<StaffMember['department']>('housekeeping');
  const [hasAccount, setHasAccount] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [perms, setPerms] = useState<string[]>(ROLE_DEFAULT_PERMISSIONS.housekeeping);
  const [feedback, setFeedback] = useState('');

  if (!isOwner) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
        <Lock className="w-8 h-8 text-amber-500 mx-auto" />
        <h3 className="text-base font-bold text-slate-900">Accès réservé au responsable du projet</h3>
        <p className="text-xs text-slate-500">
          Seul l’utilisateur principal ayant créé cet hôtel peut gérer le personnel et les droits d’accès.
        </p>
      </div>
    );
  }

  const staffList = project.staff || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const err = await onAddStaff(
      {
        name: name.trim(),
        email: hasAccount && email.trim() ? email.trim().toLowerCase() : undefined,
        department: dept,
        hasAccount,
        permissions: hasAccount ? perms : [],
      },
      hasAccount ? password : undefined
    );
    if (err) {
      setFeedback(err);
    } else {
      setFeedback(`${name.trim()} ajouté au personnel ✓`);
      setName('');
      setEmail('');
      setPassword('');
      setTimeout(() => setFeedback(''), 3500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-600" />
          {lang === 'fr'
            ? `Gestion du Personnel & Accès (${staffList.length})`
            : `Staff Management & Access (${staffList.length})`}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Ajoutez votre personnel (gouvernance, réception, spa, bar...), assignez-les au nettoyage des chambres et contrôlez leurs accès à l’application.
        </p>
      </div>

      {/* Add Staff Form */}
      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 text-xs">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
          <UserPlus className="w-4 h-4 text-indigo-600" /> Ajouter un membre du personnel
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="font-semibold text-slate-600">Nom complet *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Amina K."
              className="w-full mt-1 px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600">Service / Pôle</label>
            <select
              value={dept}
              onChange={(e) => {
                const d = e.target.value as StaffMember['department'];
                setDept(d);
                setPerms(ROLE_DEFAULT_PERMISSIONS[DEPT_TO_ROLE[d]]);
              }}
              className="w-full mt-1 px-3 py-2 border rounded-lg bg-white font-semibold"
            >
              {Object.entries(DEPT_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>{lbl}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={hasAccount}
                onChange={(e) => setHasAccount(e.target.checked)}
              />
              Créer un accès de connexion PMS
            </label>
          </div>
        </div>

        {hasAccount && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600">E-mail de connexion *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="employe@hotel.com"
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Mot de passe initial (si nouveau compte)</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8+ car., Maj, Chiffre, Spécial"
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                Éléments de l’application autorisés :
              </div>
              <div className="flex flex-wrap gap-2">
                {FEATURE_PERMISSIONS.map((fp) => {
                  const checked = perms.includes(fp.id);
                  return (
                    <label
                      key={fp.id}
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer flex items-center gap-1.5 ${
                        checked ? 'bg-indigo-50 border-indigo-300 text-indigo-800 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setPerms(
                            e.target.checked ? [...perms, fp.id] : perms.filter((x) => x !== fp.id)
                          )
                        }
                      />
                      {fp.label}
                    </label>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {feedback && (
          <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-semibold">
            {feedback}
          </div>
        )}

        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
        >
          Enregistrer ce membre du personnel
        </button>
      </form>

      {/* Staff Directory */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
        <h3 className="font-bold text-slate-900 text-sm">Équipe enregistrée sur cet hôtel</h3>
        {staffList.length === 0 ? (
          <p className="text-slate-400">Aucun membre du personnel enregistré pour le moment.</p>
        ) : (
          <div className="divide-y divide-slate-100 space-y-3">
            {staffList.map((st) => (
              <div key={st.id} className="pt-3 first:pt-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 text-sm">{st.name}</span>
                    <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold text-[10px]">
                      {DEPT_LABELS[st.department]}
                    </span>
                    {st.email && <span className="ml-2 text-slate-500">{st.email}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteStaff(st.id)}
                    className="px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Supprimer
                  </button>
                </div>

                {st.hasAccount && (
                  <div className="flex flex-wrap gap-1.5">
                    {FEATURE_PERMISSIONS.map((fp) => {
                      const has = st.permissions.includes(fp.id);
                      return (
                        <button
                          key={fp.id}
                          type="button"
                          onClick={() =>
                            onUpdateStaffPermissions(
                              st.id,
                              has ? st.permissions.filter((x) => x !== fp.id) : [...st.permissions, fp.id]
                            )
                          }
                          className={`px-2 py-0.5 rounded text-[10px] border transition ${
                            has
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          {has ? '✓ ' : '+ '}
                          {fp.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
