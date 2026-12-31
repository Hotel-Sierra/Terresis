import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { IndianState, Industry, Prospect, TerresisProduct } from '../types';
import { INDIAN_STATES, INDUSTRIES } from '../data/products';
import {
  calculateScoreAndPriority,
  generateLocalIntelBrief,
  inferProductMatch,
} from '../services/scoringEngine';

interface AddProspectModalProps {
  open: boolean;
  owner: string;
  onClose: () => void;
  onAdd: (prospect: Prospect) => void;
}

export function AddProspectModal({ open, owner, onClose, onAdd }: AddProspectModalProps) {
  const [company, setCompany] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [industry, setIndustry] = useState<Industry>('Rubber Compounding');
  const [city, setCity] = useState('');
  const [state, setState] = useState<IndianState>('Gujarat');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [volume, setVolume] = useState('');
  const [requirement, setRequirement] = useState('');
  const [productOverride, setProductOverride] = useState<TerresisProduct | 'auto'>('auto');
  const [notes, setNotes] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim()) return;
    const now = new Date().toISOString();
    const productMatch =
      productOverride === 'auto'
        ? inferProductMatch(industry, requirement)
        : productOverride;
    const estAnnualVolumeMt = volume ? Number(volume) : undefined;

    const prospect: Prospect = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim() || 'Procurement Team',
      role: role.trim(),
      company: company.trim(),
      industry,
      city: city.trim(),
      state,
      email: email.trim(),
      phone: phone.trim(),
      website: website.trim(),
      requirement: requirement.trim() || `${productMatch} industrial evaluation`,
      productMatch,
      priority: 'Standard',
      score: 60,
      status: 'New',
      estAnnualVolumeMt: estAnnualVolumeMt && estAnnualVolumeMt > 0 ? estAnnualVolumeMt : undefined,
      owner: owner || 'HarshilRaj',
      notes: notes.trim(),
      source: 'manual',
      createdAt: now,
      updatedAt: now,
    };

    const { score, priority } = calculateScoreAndPriority(prospect);
    prospect.score = score;
    prospect.priority = priority;
    prospect.intel = generateLocalIntelBrief(prospect);

    onAdd(prospect);
    setCompany('');
    setName('');
    setRole('');
    setCity('');
    setEmail('');
    setPhone('');
    setWebsite('');
    setVolume('');
    setRequirement('');
    setNotes('');
    setProductOverride('auto');
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="animate-backdrop fixed inset-0 bg-slate-900/35" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="animate-modal relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#14532d]" />
              <h2 className="text-[15px] font-semibold text-slate-900">Add Manufacturer Account</h2>
            </div>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Automatically scores priority and matches Manmag, XPmag, or XLcure.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto px-5 py-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Company Name *</label>
            <input
              required
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Gujarat Polymer Works"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Contact Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Amit Shah"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Role / Title</label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Procurement Manager"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Industry</label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value as Industry)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            >
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Terresis Product</label>
            <select
              value={productOverride}
              onChange={(e) => setProductOverride(e.target.value as TerresisProduct | 'auto')}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            >
              <option value="auto">Auto-Match (Recommended)</option>
              <option value="Manmag">Manmag</option>
              <option value="XPmag">XPmag</option>
              <option value="XLcure">XLcure</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Vapi"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">State / Hub</label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value as IndianState)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.in"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Phone / WhatsApp</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              className="tabular-nums w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Website (optional)</label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://company.in"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Est. Annual Vol (MT)</label>
            <input
              type="number"
              min={0}
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              placeholder="e.g. 120"
              className="tabular-nums w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Requirement / Application</label>
            <input
              type="text"
              value={requirement}
              onChange={(e) => setRequirement(e.target.value)}
              placeholder="e.g. Light MgO scorch retardant for polychloroprene hoses"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Source context, current supplier, or upcoming tender..."
              className="w-full resize-none rounded-md border border-slate-200 px-3 py-2 text-[12.5px] outline-none focus:border-[#14532d]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-[#14532d] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
          >
            Add Account
          </button>
        </div>
      </form>
    </div>
  );
}
