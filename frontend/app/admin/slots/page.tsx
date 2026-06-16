'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Edit2, CheckCircle2, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { ParkingSlot, SlotStatus } from '@/types/parking';

export default function AdminSlots() {
  const router = useRouter();
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  // Forms & Modals states
  const [newSlotId, setNewSlotId] = useState('');
  const [newSlotStatus, setNewSlotStatus] = useState<SlotStatus>('available');
  const [editingSlot, setEditingSlot] = useState<ParkingSlot | null>(null);
  const [editSlotId, setEditSlotId] = useState('');
  const [editSlotStatus, setEditSlotStatus] = useState<SlotStatus>('available');
  
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  const fetchSlots = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE_URL}/slots`, {
        headers: {
          'Authorization': `Bearer ${token || ''}`
        }
      });
      
      if (res.status === 401) {
        localStorage.removeItem('admin_token');
        router.push('/admin/login');
        return;
      }

      if (!res.ok) {
        throw new Error('Gagal mengambil daftar slot parkir.');
      }
      const data = await res.json();
      setSlots(data || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Gagal terhubung dengan server API.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const cleanId = newSlotId.trim().toUpperCase();
    if (!cleanId) {
      setFormError('ID Slot wajib diisi');
      return;
    }

    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE_URL}/slots`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || ''}`
        },
        body: JSON.stringify({ slot_id: cleanId, status: newSlotStatus }),
      });

      if (res.status === 401) {
        localStorage.removeItem('admin_token');
        router.push('/admin/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Gagal menambahkan slot baru.');
      }

      setNewSlotId('');
      setSuccessMsg(`Slot ${cleanId} berhasil didaftarkan.`);
      fetchSlots();
    } catch (err: any) {
      setFormError(err.message);
    }
  };

  const handleOpenEdit = (slot: ParkingSlot) => {
    setEditingSlot(slot);
    setEditSlotId(slot.slot_id);
    setEditSlotStatus(slot.status);
    setFormError(null);
    setSuccessMsg(null);
  };

  const handleUpdateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;

    setFormError(null);
    setSuccessMsg(null);

    const cleanId = editSlotId.trim().toUpperCase();
    if (!cleanId) {
      setFormError('ID Slot wajib diisi');
      return;
    }

    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE_URL}/slots/${editingSlot.slot_id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || ''}`
        },
        body: JSON.stringify({ slot_id: cleanId, status: editSlotStatus }),
      });

      if (res.status === 401) {
        localStorage.removeItem('admin_token');
        router.push('/admin/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Gagal memperbarui slot.');
      }

      setEditingSlot(null);
      setSuccessMsg(`Slot ${editingSlot.slot_id} berhasil diperbarui.`);
      fetchSlots();
    } catch (err: any) {
      setFormError(err.message);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus slot ${slotId}?`)) return;

    setFormError(null);
    setSuccessMsg(null);

    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE_URL}/slots/${slotId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token || ''}`
        }
      });

      if (res.status === 401) {
        localStorage.removeItem('admin_token');
        router.push('/admin/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Gagal menghapus slot.');
      }

      setSuccessMsg(`Slot ${slotId} berhasil dihapus.`);
      fetchSlots();
    } catch (err: any) {
      setFormError(err.message);
    }
  };

  return (
    <div className="flex flex-col gap-6 md:gap-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-100 tracking-tight">Manajemen Slot Parkir</h2>
          <p className="text-xs font-semibold text-slate-400">Tambah, ubah, atau hapus konfigurasi serta status slot parkir dalam sistem.</p>
        </div>
      </section>

      {/* Success/Error Alerts */}
      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl text-xs font-bold flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {formError && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-xs font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Editor Box */}
      {editingSlot && (
        <section className="bg-indigo-950/20 border border-indigo-500/30 rounded-2xl p-5 md:p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-indigo-500/10 rounded-full blur-2xl" />
          <h3 className="text-sm font-black text-slate-200 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Edit2 className="w-4 h-4 text-indigo-400" />
            Edit Slot: {editingSlot.slot_id}
          </h3>
          <form onSubmit={handleUpdateSlot} className="flex flex-wrap items-end gap-5">
            <div className="flex flex-col gap-1.5 w-full sm:w-44">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">ID / Label Slot</label>
              <input 
                type="text"
                required
                value={editSlotId}
                onChange={(e) => setEditSlotId(e.target.value)}
                className="bg-slate-950/60 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5 w-full sm:w-44">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Status Okupansi</label>
              <select 
                value={editSlotStatus}
                onChange={(e) => setEditSlotStatus(e.target.value as SlotStatus)}
                className="bg-slate-950/60 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none w-full cursor-pointer"
              >
                <option value="available">Tersedia (Kosong)</option>
                <option value="occupied">Terisi (Occupied)</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button 
                type="submit"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/20 text-white text-xs font-bold rounded-xl cursor-pointer transition-all duration-200"
              >
                Simpan Perubahan
              </button>
              <button 
                type="button"
                onClick={() => setEditingSlot(null)}
                className="px-4 py-2.5 text-xs text-slate-500 hover:text-slate-300 font-bold transition-colors duration-200 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Main Creation & Grid Container */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Creator panel */}
        <div className="bg-slate-900/50 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-xl w-full">
          <h3 className="text-sm font-black text-slate-300 uppercase tracking-wider mb-5 flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-400" />
            Tambah Slot Baru
          </h3>
          <form onSubmit={handleAddSlot} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">ID / Label Slot</label>
              <input 
                type="text"
                required
                placeholder="Contoh: A11"
                value={newSlotId}
                onChange={(e) => setNewSlotId(e.target.value)}
                className="bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs text-slate-200 outline-none w-full placeholder:text-slate-600 transition-all duration-300"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Status Awal</label>
              <select 
                value={newSlotStatus}
                onChange={(e) => setNewSlotStatus(e.target.value as SlotStatus)}
                className="bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs text-slate-200 outline-none w-full cursor-pointer transition-all duration-300"
              >
                <option value="available">Tersedia (Kosong)</option>
                <option value="occupied">Terisi (Occupied)</option>
              </select>
            </div>

            <button 
              type="submit"
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-widest shadow-lg transition-all duration-300 hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
            >
              Daftarkan Slot
            </button>
          </form>
        </div>

        {/* Slots listing grid */}
        <div className="lg:col-span-2 bg-slate-900/50 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-xl w-full">
          <h3 className="text-sm font-black text-slate-300 uppercase tracking-wider mb-5 flex items-center justify-between">
            <span>Daftar Slot Terdaftar ({slots.length})</span>
            <button
              onClick={fetchSlots}
              className="text-slate-500 hover:text-indigo-400 p-1 rounded-lg hover:bg-slate-800/50 transition-all duration-200 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </h3>

          {error && (
            <div className="mb-4 text-xs font-bold text-rose-400">
              {error}
            </div>
          )}

          {slots.length === 0 ? (
            <div className="py-12 text-center text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">
              Memuat data slot...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[500px] overflow-y-auto pr-2">
              {slots.map((slot) => {
                const isAvailable = slot.status === 'available';
                return (
                  <div 
                    key={slot.slot_id} 
                    className={`flex items-center justify-between p-3.5 bg-slate-950/30 border rounded-2xl transition-all duration-300 hover:border-slate-700/60
                      ${isAvailable ? 'border-emerald-500/10' : 'border-rose-500/10'}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-1.5 rounded-lg border ${isAvailable ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400' : 'bg-rose-500/5 border-rose-500/10 text-rose-400'}`}>
                        {isAvailable ? <CheckCircle2 className="w-4 h-4 animate-pulse" /> : <XCircle className="w-4 h-4" />}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-extrabold text-slate-200">{slot.slot_id}</span>
                        <span className="text-[9px] font-black uppercase text-slate-500 tracking-wider">
                          {isAvailable ? 'KOSONG' : 'TERISI'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(slot)}
                        className="p-2 text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/5 rounded-xl border border-transparent hover:border-indigo-500/20 transition-all duration-200 cursor-pointer"
                        title="Edit slot"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteSlot(slot.slot_id)}
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl border border-transparent hover:border-rose-500/20 transition-all duration-200 cursor-pointer"
                        title="Hapus slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </section>

    </div>
  );
}
