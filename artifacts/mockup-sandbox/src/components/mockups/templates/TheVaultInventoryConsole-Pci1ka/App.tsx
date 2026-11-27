import { useState } from 'react';
import {
  ArrowUpRight, ArrowDownRight, Plus, Minus, Search, Bell,
  CircleDot, AlertTriangle, ArrowRight, Package, Clock, Gem
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, Cell
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

const INK = '#141311';
const PAPER = '#F4F1EA';
const CARD = '#FFFFFF';
const ACCENT = '#9A3B26'; // oxidized copper red
const SAGE = '#3D4A3A';

const movementData = [
  { m: 'JAN', units: 14 }, { m: 'FEB', units: 11 }, { m: 'MAR', units: 19 },
  { m: 'APR', units: 16 }, { m: 'MAY', units: 24 }, { m: 'JUN', units: 21 },
  { m: 'JUL', units: 28 }, { m: 'AUG', units: 23 }, { m: 'SEP', units: 31 },
];

const collectionData = [
  { name: 'Méridienne', stock: 42, value: 3.61, status: 'healthy' },
  { name: 'Tourbillon Nu', stock: 7, value: 1.94, status: 'low' },
  { name: 'Calibre Ouest', stock: 28, value: 1.12, status: 'healthy' },
  { name: 'Lune Sauvage', stock: 3, value: 0.87, status: 'critical' },
  { name: 'Atelier Zéro', stock: 19, value: 0.74, status: 'healthy' },
];

const skus = [
  { ref: 'MR-1947-RG', name: 'Méridienne 38 Rose Gold', collection: 'Méridienne', stock: 14, allocated: 6, price: '€48,200', movement: '+3' },
  { ref: 'TN-0021-PT', name: 'Tourbillon Nu Platinum', collection: 'Tourbillon Nu', stock: 2, allocated: 5, price: '€312,000', movement: '−1' },
  { ref: 'CO-1188-ST', name: 'Calibre Ouest Steel 41', collection: 'Calibre Ouest', stock: 11, allocated: 2, price: '€19,400', movement: '+2' },
  { ref: 'LS-0007-WG', name: 'Lune Sauvage White Gold', collection: 'Lune Sauvage', stock: 1, allocated: 3, price: '€186,500', movement: '0' },
  { ref: 'AZ-0440-TI', name: 'Atelier Zéro Titanium', collection: 'Atelier Zéro', stock: 8, allocated: 1, price: '€27,900', movement: '+4' },
  { ref: 'MR-1952-YG', name: 'Méridienne 41 Yellow Gold', collection: 'Méridienne', stock: 9, allocated: 4, price: '€52,800', movement: '+1' },
];

const filters = ['All', 'Méridienne', 'Tourbillon Nu', 'Calibre Ouest', 'Lune Sauvage', 'Atelier Zéro'];

function StatusDot({ status }) {
  const c = status === 'critical' ? ACCENT : status === 'low' ? '#C6912B' : SAGE;
  return <span className="inline-block w-[7px] h-[7px]" style={{ background: c }} />;
}

export default function App() {
  const [filter, setFilter] = useState('All');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [hoveredBar, setHoveredBar] = useState(null);

  const visibleSkus = filter === 'All' ? skus : skus.filter(s => s.collection === filter);

  return (
    <div className="min-h-screen" style={{ background: PAPER, color: INK }}>
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      <style dangerouslySetInnerHTML={{ __html: `
        * { box-sizing: border-box; }
        body { margin: 0; }
        .display { font-family: 'Fraunces', serif; font-weight: 300; letter-spacing: -0.04em; }
        .mono { font-family: 'JetBrains Mono', monospace; }
        .sans { font-family: 'Inter', sans-serif; }
        .card { background: ${CARD}; border: 1px solid ${INK}; }
        ::selection { background: ${INK}; color: ${PAPER}; }
        .tick-label { font-family: 'JetBrains Mono', monospace; font-size: 10px; fill: #8A857B; letter-spacing: 0.08em; }
        .row-hover { transition: background 0.15s ease; }
        .row-hover:hover { background: ${PAPER}; }
        .filter-btn { transition: all 0.15s ease; }
        .signup-input::placeholder { color: rgba(244,241,234,0.45); }
        .signup-input:focus { outline: none; }
        @keyframes tick { 0%,100% { opacity: 1; } 50% { opacity: 0.2; } }
        .live-dot { animation: tick 2s ease-in-out infinite; }
      ` }} />

      {/* ── Top bar ───────────────────────────────── */}
      <header className="sans flex items-center justify-between px-6 md:px-10 py-5 border-b" style={{ borderColor: INK }}>
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-[9px] h-[9px] rounded-full" style={{ background: ACCENT }} />
            <span className="mono text-[11px] tracking-[0.25em] uppercase">Maison Verlaine</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-[12px] tracking-wide" style={{ color: '#6B665C' }}>
            <span style={{ color: INK }} className="font-medium">Inventory</span>
            <span className="hover:text-black cursor-pointer transition-colors">Allocations</span>
            <span className="hover:text-black cursor-pointer transition-colors">Provenance</span>
            <span className="hover:text-black cursor-pointer transition-colors">Ateliers</span>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <Search size={16} strokeWidth={1.5} className="cursor-pointer hover:opacity-60 transition-opacity" />
          <div className="relative cursor-pointer hover:opacity-60 transition-opacity">
            <Bell size={16} strokeWidth={1.5} />
            <span className="absolute -top-1 -right-1 w-[6px] h-[6px] rounded-full" style={{ background: ACCENT }} />
          </div>
          <div className="mono text-[10px] px-3 py-1.5 border cursor-pointer hover:bg-black hover:text-white transition-colors" style={{ borderColor: INK }}>
            FW '25 — VAULT 03
          </div>
        </div>
      </header>

      {/* ── Hero display type ─────────────────────── */}
      <section className="px-6 md:px-10 pt-10 pb-8 border-b" style={{ borderColor: INK }}>
        <div className="flex items-end justify-between flex-wrap gap-6">
          <h1 className="display" style={{ fontSize: '15vw', lineHeight: 0.8, margin: 0 }}>
            The<br />Vault
          </h1>
          <div className="sans max-w-xs pb-3">
            <p className="text-[13px] leading-relaxed" style={{ color: '#6B665C' }}>
              Every calibre, case and complication in the maison — counted, allocated, and accounted for. Updated in real time across three ateliers.
            </p>
            <div className="mono mt-4 flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase">
              <span className="live-dot inline-block w-[6px] h-[6px] rounded-full" style={{ background: SAGE }} />
              Live · 09:41 CET · Geneva
            </div>
          </div>
        </div>
      </section>

      {/* ── Bento grid ────────────────────────────── */}
      <main className="px-6 md:px-10 py-8">
        <div className="grid grid-cols-12 gap-4">

          {/* Total pieces — large stat */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="card col-span-12 md:col-span-3 p-6 flex flex-col justify-between min-h-[230px]">
            <div className="flex items-start justify-between">
              <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>Pieces in vault</span>
              <Package size={15} strokeWidth={1.25} />
            </div>
            <div>
              <div className="display" style={{ fontSize: '5.5rem', lineHeight: 0.85 }}>99</div>
              <div className="sans mt-3 flex items-center gap-2 text-[12px]">
                <span className="flex items-center gap-1 font-medium" style={{ color: SAGE }}>
                  <ArrowUpRight size={13} strokeWidth={2} /> +12
                </span>
                <span style={{ color: '#8A857B' }}>since last assembly cycle</span>
              </div>
            </div>
          </motion.div>

          {/* Valuation */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="card col-span-12 md:col-span-3 p-6 flex flex-col justify-between min-h-[230px]" style={{ background: INK, color: PAPER, borderColor: INK }}>
            <div className="flex items-start justify-between">
              <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#9B958A' }}>Vault valuation</span>
              <Gem size={15} strokeWidth={1.25} />
            </div>
            <div>
              <div className="display" style={{ fontSize: '4.25rem', lineHeight: 0.85 }}>€8.28<span className="text-[2rem] align-top">M</span></div>
              <div className="sans mt-3 flex items-center gap-2 text-[12px]">
                <span className="flex items-center gap-1 font-medium" style={{ color: '#C6912B' }}>
                  <ArrowDownRight size={13} strokeWidth={2} /> −2.1%
                </span>
                <span style={{ color: '#9B958A' }}>after Tourbillon allocation</span>
              </div>
            </div>
          </motion.div>

          {/* Movement chart */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="card col-span-12 md:col-span-6 p-6 min-h-[230px] flex flex-col">
            <div className="flex items-start justify-between mb-2">
              <div>
                <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>Outbound movement</span>
                <div className="display text-2xl mt-1">31 pieces shipped — September</div>
              </div>
              <div className="mono text-[10px] px-2 py-1 border" style={{ borderColor: '#D8D3C8', color: '#8A857B' }}>9 MO</div>
            </div>
            <div className="flex-1 -ml-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={movementData} margin={{ top: 10, right: 8, bottom: 0, left: -18 }}>
                  <XAxis dataKey="m" axisLine={false} tickLine={false} tick={{ className: 'tick-label' }} dy={6} />
                  <YAxis axisLine={false} tickLine={false} tick={{ className: 'tick-label' }} width={40} />
                  <Tooltip
                    cursor={{ stroke: INK, strokeWidth: 1, strokeDasharray: '3 3' }}
                    contentStyle={{ background: INK, border: 'none', borderRadius: 0, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: PAPER }}
                    labelStyle={{ color: '#9B958A' }}
                    itemStyle={{ color: PAPER }}
                  />
                  <Area type="stepAfter" dataKey="units" stroke={INK} strokeWidth={1.5} fill={SAGE} fillOpacity={0.12} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Collections breakdown — tall */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="card col-span-12 md:col-span-4 p-6">
            <div className="flex items-start justify-between mb-6">
              <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>By collection</span>
              <Clock size={15} strokeWidth={1.25} />
            </div>
            <div className="space-y-0">
              {collectionData.map((c, i) => (
                <div key={c.name} className="row-hover py-3.5 px-2 -mx-2 cursor-pointer border-t" style={{ borderColor: i === 0 ? 'transparent' : '#E8E4DA' }}
                  onClick={() => setFilter(c.name)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <StatusDot status={c.status} />
                      <span className="display text-[17px]">{c.name}</span>
                    </div>
                    <span className="mono text-[12px]">{String(c.stock).padStart(2, '0')} pcs</span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex-1 h-[3px]" style={{ background: '#EBE7DD' }}>
                      <div className="h-full" style={{ width: `${(c.stock / 42) * 100}%`, background: c.status === 'critical' ? ACCENT : c.status === 'low' ? '#C6912B' : INK }} />
                    </div>
                    <span className="mono text-[10px]" style={{ color: '#8A857B' }}>€{c.value}M</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t flex items-center justify-between" style={{ borderColor: INK }}>
              <span className="sans text-[12px]" style={{ color: '#6B665C' }}>2 collections under reserve threshold</span>
              <AlertTriangle size={14} strokeWidth={1.5} style={{ color: ACCENT }} />
            </div>
          </motion.div>

          {/* SKU table — wide */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="card col-span-12 md:col-span-8 p-6">
            <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
              <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>Reference register</span>
              <div className="flex flex-wrap gap-1.5">
                {filters.map(f => (
                  <button key={f} onClick={() => setFilter(f)}
                    className="filter-btn sans text-[11px] px-3 py-1.5 border"
                    style={{
                      borderColor: filter === f ? INK : '#D8D3C8',
                      background: filter === f ? INK : 'transparent',
                      color: filter === f ? PAPER : '#6B665C',
                    }}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden md:grid grid-cols-12 gap-3 pb-2 border-b mono text-[9px] tracking-[0.18em] uppercase" style={{ borderColor: INK, color: '#8A857B' }}>
              <span className="col-span-2">Reference</span>
              <span className="col-span-4">Piece</span>
              <span className="col-span-2 text-right">Stock / Alloc</span>
              <span className="col-span-2 text-right">Retail</span>
              <span className="col-span-2 text-right">30d Δ</span>
            </div>

            <AnimatePresence mode="popLayout">
              {visibleSkus.map((s) => (
                <motion.div key={s.ref} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
                  className="row-hover grid grid-cols-12 gap-3 items-center py-3.5 border-b cursor-pointer px-2 -mx-2"
                  style={{ borderColor: '#E8E4DA' }}>
                  <span className="col-span-4 md:col-span-2 mono text-[11px]" style={{ color: '#6B665C' }}>{s.ref}</span>
                  <span className="col-span-8 md:col-span-4 display text-[16px]">{s.name}</span>
                  <span className="col-span-4 md:col-span-2 mono text-[12px] text-right">
                    <span style={{ color: s.stock <= 2 ? ACCENT : INK, fontWeight: 500 }}>{String(s.stock).padStart(2, '0')}</span>
                    <span style={{ color: '#B5B0A4' }}> / {String(s.allocated).padStart(2, '0')}</span>
                  </span>
                  <span className="col-span-4 md:col-span-2 mono text-[12px] text-right">{s.price}</span>
                  <span className="col-span-4 md:col-span-2 mono text-[12px] text-right" style={{ color: s.movement.startsWith('+') ? SAGE : s.movement.startsWith('−') ? ACCENT : '#B5B0A4' }}>{s.movement}</span>
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="mt-4 flex items-center justify-between">
              <span className="sans text-[12px]" style={{ color: '#8A857B' }}>{visibleSkus.length} of 24 references shown</span>
              <button className="sans text-[12px] flex items-center gap-1.5 font-medium hover:gap-2.5 transition-all">
                Open full register <ArrowRight size={13} strokeWidth={2} />
              </button>
            </div>
          </motion.div>

          {/* Atelier capacity small cards */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="card col-span-6 md:col-span-2 p-5 flex flex-col justify-between min-h-[170px]">
            <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>Geneva</span>
            <div>
              <div className="display text-[2.6rem]" style={{ lineHeight: 0.9 }}>87%</div>
              <div className="sans text-[11px] mt-2" style={{ color: '#6B665C' }}>bench capacity</div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
            className="card col-span-6 md:col-span-2 p-5 flex flex-col justify-between min-h-[170px]">
            <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>Le Locle</span>
            <div>
              <div className="display text-[2.6rem]" style={{ lineHeight: 0.9 }}>54%</div>
              <div className="sans text-[11px] mt-2" style={{ color: '#6B665C' }}>bench capacity</div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="card col-span-12 md:col-span-3 p-5 flex flex-col justify-between min-h-[170px]" style={{ background: SAGE, color: PAPER, borderColor: SAGE }}>
            <div className="flex items-start justify-between">
              <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: 'rgba(244,241,234,0.6)' }}>Next assembly run</span>
              <CircleDot size={14} strokeWidth={1.5} />
            </div>
            <div>
              <div className="display text-[2rem]" style={{ lineHeight: 0.95 }}>Méridienne 38<br />× 12 cases</div>
              <div className="mono text-[10px] mt-3 tracking-[0.15em] uppercase" style={{ color: 'rgba(244,241,234,0.6)' }}>Begins 14 OCT · 6 wk lead</div>
            </div>
          </motion.div>

          {/* Signup CTA — accent card */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
            className="col-span-12 md:col-span-5 p-6 md:p-7 flex flex-col justify-between min-h-[170px]" style={{ background: ACCENT, color: PAPER, border: `1px solid ${ACCENT}` }}>
            <div>
              <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: 'rgba(244,241,234,0.65)' }}>Verlaine Vault — Private Beta</span>
              <h3 className="display text-[1.9rem] md:text-[2.3rem] mt-2" style={{ lineHeight: 0.95 }}>
                Run your own atelier on this system.
              </h3>
            </div>
            {!submitted ? (
              <form className="mt-5 flex border-b pb-2" style={{ borderColor: 'rgba(244,241,234,0.5)' }}
                onSubmit={(e) => { e.preventDefault(); if (email) setSubmitted(true); }}>
                <input
                  className="signup-input mono flex-1 bg-transparent text-[13px]"
                  style={{ color: PAPER }}
                  placeholder="atelier@maison.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button type="submit" className="sans text-[12px] font-medium flex items-center gap-1.5 hover:gap-3 transition-all">
                  Request access <ArrowRight size={14} strokeWidth={2} />
                </button>
              </form>
            ) : (
              <div className="mt-5 mono text-[12px] tracking-[0.1em] flex items-center gap-2 pb-2 border-b" style={{ borderColor: 'rgba(244,241,234,0.5)' }}>
                <span className="w-[6px] h-[6px] rounded-full" style={{ background: PAPER }} />
                NOTED — INVITATION FOLLOWS BY COURIER (AND EMAIL)
              </div>
            )}
          </motion.div>

        </div>

        {/* Footer */}
        <footer className="mt-10 pt-5 border-t flex items-center justify-between flex-wrap gap-3" style={{ borderColor: INK }}>
          <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>Maison Verlaine · Manufacture d'Horlogerie · Est. 1947</span>
          <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: '#8A857B' }}>Vault audit signed — 28.09.2025</span>
        </footer>
      </main>
    </div>
  );
}