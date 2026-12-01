import React, { useState } from 'react';
import { Sparkles, Wrench, Package, ShoppingCart, Plus, Trash2 } from 'lucide-react';
import type { CatalogItem, HotelProject, Language, Room, RoomStatus, RoomType } from '../types/pms';
import { formatMoney } from '../lib/format';

interface HousekeepingInventoryViewProps {
  mode: 'housekeeping' | 'inventory';
  project: HotelProject;
  lang: Language;
  onUpdateRoomStatus: (roomId: string, status: RoomStatus) => void;
  onUpdateRoomDetails: (roomId: string, patch: Partial<Room>) => void;
  onAddMaintenanceTicket: (roomId: string, title: string, priority: 'low' | 'medium' | 'high') => void;
  onResolveTicket: (ticketId: string) => void;
  onSellCatalogItemToRoom: (itemId: string, resId: string, qty: number) => void;
  onRestockItem: (itemId: string, qty: number) => void;
  onUpdateCatalog: (catalog: CatalogItem[]) => void;
}

const ALL_ROOM_TYPES: RoomType[] = [
  'Simple',
  'Double',
  'Triple',
  'Standard',
  'Supérieure',
  'Deluxe',
  'Silver',
  'Gold',
  'Suite',
  'Familiale',
];

const POS_CATEGORIES: { id: CatalogItem['category']; label: string }[] = [
  { id: 'bar', label: 'Boissons / Bar' },
  { id: 'room_service', label: 'Room Service' },
  { id: 'in_room', label: 'Service en chambre' },
  { id: 'minibar', label: 'Minibar' },
  { id: 'spa', label: 'Spa' },
  { id: 'massage', label: 'Massage' },
  { id: 'care', label: 'Soins & Crèmes' },
  { id: 'linen', label: 'Linge' },
  { id: 'amenities', label: 'Produits d’accueil' },
  { id: 'custom', label: 'Personnalisé' },
];

export const HousekeepingInventoryView: React.FC<HousekeepingInventoryViewProps> = ({
  mode,
  project,
  lang,
  onUpdateRoomStatus,
  onUpdateRoomDetails,
  onAddMaintenanceTicket,
  onResolveTicket,
  onSellCatalogItemToRoom,
  onRestockItem,
  onUpdateCatalog,
}) => {
  const [ticketRoomId, setTicketRoomId] = useState(project.rooms[0]?.id || '');
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketPriority, setTicketPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Housekeeping filters & sort
  const [hkFilterType, setHkFilterType] = useState<string>('ALL');
  const [hkFilterStatus, setHkFilterStatus] = useState<string>('ALL');
  const [hkSortBy, setHkSortBy] = useState<'number' | 'type' | 'status' | 'rate'>('number');

  // POS state
  const inHouse = project.reservations.filter((r) => r.status === 'checked_in');
  const [selectedResId, setSelectedResId] = useState(inHouse[0]?.id || '');
  const [restockQtyByItem, setRestockQtyByItem] = useState<Record<string, number>>({});
  const [newItemName, setNewItemName] = useState('');
  const [newItemCat, setNewItemCat] = useState<CatalogItem['category']>('bar');
  const [newItemPrice, setNewItemPrice] = useState(5000);
  const [newItemStock, setNewItemStock] = useState(10);

  const staffCleaners = (project.staff || []).filter((s) => s.department === 'housekeeping' || s.department === 'manager');

  if (mode === 'housekeeping') {
    const visibleRooms = project.rooms
      .filter((r) => (hkFilterType === 'ALL' ? true : r.type === hkFilterType))
      .filter((r) => (hkFilterStatus === 'ALL' ? true : r.status === hkFilterStatus))
      .sort((a, b) => {
        if (hkSortBy === 'type') return a.type.localeCompare(b.type);
        if (hkSortBy === 'status') return a.status.localeCompare(b.status);
        if (hkSortBy === 'rate') return b.baseRate - a.baseRate;
        return a.number.localeCompare(b.number, undefined, { numeric: true });
      });

    return (
      <div className="space-y-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              {lang === 'fr' ? 'Housekeeping, Types de Chambres & Maintenance' : 'Housekeeping & Maintenance'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Modifiez ici le statut (Libre, Occupée, Hors service...), le type (Simple, Double, Triple, Gold, Silver, Suite...), le tarif et la personne qui nettoie.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <select value={hkFilterType} onChange={(e) => setHkFilterType(e.target.value)} className="px-2.5 py-1.5 border rounded-lg bg-slate-50 font-semibold">
              <option value="ALL">Tous types ({project.rooms.length})</option>
              {ALL_ROOM_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select value={hkFilterStatus} onChange={(e) => setHkFilterStatus(e.target.value)} className="px-2.5 py-1.5 border rounded-lg bg-slate-50 font-semibold">
              <option value="ALL">Tous statuts</option>
              <option value="available">Libre & Propre</option>
              <option value="inspected">Inspectée</option>
              <option value="occupied">Occupée</option>
              <option value="dirty">À nettoyer</option>
              <option value="cleaning">En nettoyage</option>
              <option value="out_of_order">Hors service</option>
            </select>
            <select value={hkSortBy} onChange={(e) => setHkSortBy(e.target.value as 'number' | 'type' | 'status' | 'rate')} className="px-2.5 py-1.5 border rounded-lg bg-slate-50 font-semibold">
              <option value="number">Trier par N°</option>
              <option value="type">Trier par Type</option>
              <option value="status">Trier par Statut</option>
              <option value="rate">Trier par Tarif</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleRooms.map((room) => {
            const stay = project.reservations.find((r) => r.roomId === room.id && r.status === 'checked_in');
            return (
              <div key={room.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-sm">Ch. {room.number}</span>
                  <select
                    value={room.type}
                    onChange={(e) => onUpdateRoomDetails(room.id, { type: e.target.value as RoomType })}
                    className="px-2 py-1 border rounded-md bg-slate-50 text-[11px] font-semibold"
                    title="Type de chambre"
                  >
                    {ALL_ROOM_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {stay && project.config.modules.housekeepingMode === 'optional_guest_choice' && (
                  <div
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded inline-block ${
                      stay.housekeepingChoice === 'declined'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {stay.housekeepingChoice === 'declined' ? 'Ménage refusé (Éco)' : 'Ménage demandé'}
                  </div>
                )}

                <select
                  value={room.status}
                  onChange={(e) => onUpdateRoomStatus(room.id, e.target.value as RoomStatus)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold bg-slate-50"
                >
                  <option value="available">Libre & Propre</option>
                  <option value="inspected">Inspectée (Prête)</option>
                  <option value="occupied">Occupée</option>
                  <option value="dirty">À nettoyer</option>
                  <option value="cleaning">En nettoyage</option>
                  <option value="out_of_order">Hors service</option>
                </select>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Tarif :</span>
                  <input
                    type="number"
                    value={room.baseRate}
                    onChange={(e) => onUpdateRoomDetails(room.id, { baseRate: Number(e.target.value) })}
                    className="w-24 px-2 py-1 border rounded text-right font-semibold bg-white"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Ménage :</span>
                  <select
                    value={room.assignedHousekeeper || ''}
                    onChange={(e) => onUpdateRoomDetails(room.id, { assignedHousekeeper: e.target.value })}
                    className="flex-1 px-2 py-1 border rounded bg-white text-[11px]"
                  >
                    <option value="">Non assignée</option>
                    {staffCleaners.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                    {room.assignedHousekeeper &&
                      !staffCleaners.some((s) => s.name === room.assignedHousekeeper) && (
                        <option value={room.assignedHousekeeper}>{room.assignedHousekeeper}</option>
                      )}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        {/* Maintenance Tickets */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-red-500" />
            Bons de travaux & Maintenance
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ticketTitle.trim()) return;
              onAddMaintenanceTicket(ticketRoomId, ticketTitle.trim(), ticketPriority);
              setTicketTitle('');
            }}
            className="flex flex-wrap gap-2"
          >
            <select value={ticketRoomId} onChange={(e) => setTicketRoomId(e.target.value)} className="px-3 py-2 border rounded-lg text-xs bg-white">
              {project.rooms.map((r) => (
                <option key={r.id} value={r.id}>Ch. {r.number}</option>
              ))}
            </select>
            <input
              value={ticketTitle}
              onChange={(e) => setTicketTitle(e.target.value)}
              placeholder="Décrire la panne (ex: Fuite lavabo, Clim...)"
              className="flex-1 min-w-[200px] px-3 py-2 border rounded-lg text-xs"
            />
            <select value={ticketPriority} onChange={(e) => setTicketPriority(e.target.value as 'low' | 'medium' | 'high')} className="px-3 py-2 border rounded-lg text-xs bg-white">
              <option value="low">Priorité Basse</option>
              <option value="medium">Priorité Moyenne</option>
              <option value="high">Haute (Bloque la chambre)</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Signaler
            </button>
          </form>

          <div className="divide-y divide-slate-100 text-xs">
            {project.maintenanceTickets.map((t) => (
              <div key={t.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">Ch. {t.roomNumber}</span> — {t.title}{' '}
                  <span className="text-slate-400">({t.reportedAt})</span>
                </div>
                {t.status !== 'resolved' ? (
                  <button
                    onClick={() => onResolveTicket(t.id)}
                    className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100"
                  >
                    Marquer résolu
                  </button>
                ) : (
                  <span className="text-emerald-600 font-semibold">Résolu ✓</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // POS & Inventory: Full user control to Add / Delete / Price / Restock / Sell
  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-4 h-4 text-indigo-600" />
            {lang === 'fr' ? 'POS & Stocks (Bar, Room Service, Spa, Soins, En chambre)' : 'POS & Inventory'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ajoutez ou supprimez librement vos articles et services (boissons, plats, spa, crèmes, massages, soins...), fixez les tarifs et suivez les ventes.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600">Chambre cible (POS) :</span>
          <select
            value={selectedResId}
            onChange={(e) => setSelectedResId(e.target.value)}
            className="px-3 py-1.5 border rounded-lg bg-slate-50 font-semibold"
          >
            {inHouse.length === 0 && <option value="">Aucun client en séjour</option>}
            {inHouse.map((r) => {
              const rm = project.rooms.find((x) => x.id === r.roomId);
              const g = project.guests.find((x) => x.id === r.guestId);
              return (
                <option key={r.id} value={r.id}>
                  Ch. {rm?.number} — {g?.firstName} {g?.lastName}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Add any custom POS item / service */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newItemName.trim()) return;
          const created: CatalogItem = {
            id: `cat-${Date.now()}`,
            name: newItemName.trim(),
            category: newItemCat,
            unitPrice: newItemPrice,
            unitCost: Math.round(newItemPrice * 0.35),
            stockQty: newItemStock,
            minThreshold: 5,
            soldCount: 0,
          };
          onUpdateCatalog([created, ...project.catalog]);
          setNewItemName('');
        }}
        className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-6 gap-2 items-end text-xs"
      >
        <div className="sm:col-span-2">
          <label className="font-semibold text-slate-600">Nouvel article ou service *</label>
          <input
            required
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder="Ex: Massage relaxant, Crème Karité, Cocktail..."
            className="w-full mt-1 px-3 py-1.5 border rounded-lg bg-white"
          />
        </div>
        <div>
          <label className="font-semibold text-slate-600">Catégorie</label>
          <select value={newItemCat} onChange={(e) => setNewItemCat(e.target.value as CatalogItem['category'])} className="w-full mt-1 px-2.5 py-1.5 border rounded-lg bg-white">
            {POS_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-semibold text-slate-600">Tarif ({project.config.currency})</label>
          <input type="number" value={newItemPrice} onChange={(e) => setNewItemPrice(Number(e.target.value))} className="w-full mt-1 px-2.5 py-1.5 border rounded-lg bg-white" />
        </div>
        <div>
          <label className="font-semibold text-slate-600">Quantité initiale</label>
          <input type="number" min={0} value={newItemStock} onChange={(e) => setNewItemStock(Number(e.target.value))} className="w-full mt-1 px-2.5 py-1.5 border rounded-lg bg-white" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Ajouter
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="text-left p-3.5">Article / Service</th>
              <th className="text-left p-3.5">Catégorie</th>
              <th className="text-right p-3.5">Tarif ({project.config.currency})</th>
              <th className="text-right p-3.5">En stock</th>
              <th className="text-right p-3.5">Vendus</th>
              <th className="text-right p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {project.catalog.map((item) => {
              const isLow = item.stockQty <= item.minThreshold;
              const isSellable = item.unitPrice > 0;
              return (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-semibold text-slate-900">{item.name}</td>
                  <td className="p-3.5 uppercase text-[10px] font-bold text-slate-500">
                    {POS_CATEGORIES.find((c) => c.id === item.category)?.label || item.category}
                  </td>
                  <td className="p-3.5 text-right">
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) =>
                        onUpdateCatalog(
                          project.catalog.map((c) =>
                            c.id === item.id ? { ...c, unitPrice: Number(e.target.value) } : c
                          )
                        )
                      }
                      className="w-24 px-2 py-1 border rounded text-right font-semibold bg-white"
                      title={isSellable ? formatMoney(item.unitPrice, project.config.currency) : 'Usage interne'}
                    />
                  </td>
                  <td className={`p-3.5 text-right font-bold tabular-nums ${isLow ? 'text-red-600' : 'text-emerald-700'}`}>
                    {item.stockQty} {isLow && '(Bas)'}
                  </td>
                  <td className="p-3.5 text-right tabular-nums text-slate-600">{item.soldCount}</td>
                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                    {isSellable && selectedResId && (
                      <button
                        onClick={() => onSellCatalogItemToRoom(item.id, selectedResId, 1)}
                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1"
                      >
                        <ShoppingCart className="w-3 h-3" /> Vendre
                      </button>
                    )}
                    <input
                      type="number"
                      min={1}
                      value={restockQtyByItem[item.id] ?? 10}
                      onChange={(e) =>
                        setRestockQtyByItem({
                          ...restockQtyByItem,
                          [item.id]: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-14 px-1.5 py-1 border border-slate-300 rounded text-center font-semibold bg-white"
                    />
                    <button
                      onClick={() => {
                        const qty = restockQtyByItem[item.id] ?? 10;
                        if (qty > 0) onRestockItem(item.id, qty);
                      }}
                      className="px-2 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold text-slate-700"
                    >
                      + Stock
                    </button>
                    <button
                      onClick={() => onUpdateCatalog(project.catalog.filter((c) => c.id !== item.id))}
                      className="p-1 text-slate-400 hover:text-red-600 inline-flex items-center"
                      title="Supprimer cet article"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {project.catalog.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  Votre catalogue POS est vide. Ajoutez vos propres boissons, plats, soins spa, massages ou articles ci-dessus.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
