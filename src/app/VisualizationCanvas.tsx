import { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { VisualizationStep } from './javaInterpreter';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ArrayStruct {
  name: string;
  data: (string | number | boolean | null)[];
  highlightIdx: number[];
  type: 'array' | 'list' | 'stack' | 'linkedlist' | 'map' | 'set';
}

// ─── Color Palette ───────────────────────────────────────────────────────────

const PAL = {
  bg: '#0b0d14',
  cell: '#1a1d2e',
  cellHL: '#22c55e',
  cellHLBg: 'rgba(34,197,94,0.13)',
  border: 'rgba(255,255,255,0.08)',
  text: '#e2e8f0',
  label: '#475569',
  pointer: '#3b82f6',
  stack: '#a78bfa',
  map: '#f59e0b',
  dim: '#1e2130',
  null: '#334155',
  nodeVal: '#1e293b',
  nodeNext: '#0f172a',
  arrowColor: '#64748b',
};

// ─── Array / List ────────────────────────────────────────────────────────────

function ArrayVis({ name, data, highlightIdx, type }: ArrayStruct) {
  const maxShow = 20;
  const items = data.slice(0, maxShow);
  const overflow = data.length - maxShow;

  const typeIcon = type === 'set' ? '{}' : '[]';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span style={{ color: PAL.label, fontSize: 10, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.07em' }}>
          {typeIcon} <strong style={{ color: '#64748b' }}>{name}</strong>
        </span>
        <span style={{ color: PAL.dim, fontSize: 9, fontFamily: "'JetBrains Mono', monospace" }}>[{data.length}]</span>
      </div>

      <div className="flex items-end gap-1 flex-wrap">
        {items.map((val, i) => {
          const isHl = highlightIdx.includes(i);
          return (
            <motion.div
              key={`${name}_${i}`}
              layout
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.015, type: 'spring', stiffness: 320, damping: 22 }}
              className="flex flex-col items-center"
            >
              <span style={{ color: PAL.dim, fontSize: 8, fontFamily: "'JetBrains Mono', monospace", marginBottom: 2 }}>{i}</span>
              <motion.div
                animate={{
                  backgroundColor: isHl ? PAL.cellHLBg : PAL.cell,
                  borderColor: isHl ? PAL.cellHL : PAL.border,
                  boxShadow: isHl ? '0 0 14px rgba(34,197,94,0.4)' : 'none',
                  scale: isHl ? 1.1 : 1,
                }}
                transition={{ duration: 0.25 }}
                style={{
                  minWidth: 44, height: 36, border: '1.5px solid', borderRadius: 5,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 600,
                  color: isHl ? PAL.cellHL : PAL.text, padding: '0 6px',
                }}
              >
                {String(val ?? 'null')}
              </motion.div>
            </motion.div>
          );
        })}
        {overflow > 0 && (
          <span style={{ color: PAL.dim, fontSize: 10, fontFamily: "'JetBrains Mono', monospace", alignSelf: 'center', marginLeft: 4 }}>
            +{overflow}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Stack ───────────────────────────────────────────────────────────────────

function StackVis({ name, data }: ArrayStruct) {
  const maxShow = 8;
  const items = [...data].reverse().slice(0, maxShow);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span style={{ color: PAL.label, fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>⬡ <strong style={{ color: '#64748b' }}>{name}</strong></span>
        <span style={{ color: PAL.dim, fontSize: 9 }}>stack</span>
      </div>
      <div className="flex flex-col gap-0.5" style={{ minWidth: 80, maxWidth: 130 }}>
        {items.length > 0 && (
          <motion.div initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }}
            style={{ color: PAL.cellHL, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, paddingLeft: 4 }}>
            ▲ TOP
          </motion.div>
        )}
        {items.map((val, i) => (
          <motion.div key={`${name}_s_${i}`} layout
            initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }}
            exit={{ scaleX: 0, opacity: 0 }}
            transition={{ delay: i * 0.04, type: 'spring', stiffness: 380, damping: 25 }}
            style={{
              height: 32, border: `1.5px solid ${i === 0 ? PAL.stack : PAL.border}`,
              borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
              backgroundColor: i === 0 ? 'rgba(167,139,250,0.12)' : PAL.cell,
              color: i === 0 ? PAL.stack : PAL.text,
              fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: i === 0 ? 700 : 400,
              boxShadow: i === 0 ? '0 0 10px rgba(167,139,250,0.25)' : 'none',
            }}>
            {String(val ?? 'null')}
          </motion.div>
        ))}
        {items.length > 0 && (
          <div style={{ height: 3, background: `linear-gradient(90deg, ${PAL.stack}, transparent)`, borderRadius: 2, opacity: 0.5 }} />
        )}
        {items.length === 0 && (
          <div style={{ color: PAL.dim, fontSize: 10, fontFamily: "'JetBrains Mono', monospace", padding: '6px 4px' }}>(empty)</div>
        )}
      </div>
    </div>
  );
}

// ─── Linked List (Rich Node Visualization) ───────────────────────────────────

function LinkedListVis({ name, data, highlightIdx }: ArrayStruct) {
  const maxShow = 10;
  const items = data.slice(0, maxShow);
  const overflow = data.length - maxShow;

  return (
    <div className="flex flex-col gap-2">
      {/* Label */}
      <div className="flex items-center gap-2">
        <span style={{ color: PAL.label, fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>
          ↔ <strong style={{ color: '#64748b' }}>{name}</strong>
        </span>
        <span style={{ color: PAL.dim, fontSize: 9, fontFamily: "'JetBrains Mono', monospace" }}>
          Node chain [{data.length}]
        </span>
      </div>

      {/* head label */}
      {items.length > 0 && (
        <div className="flex flex-col gap-0" style={{ width: 'fit-content' }}>
          <div style={{ color: PAL.pointer, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, marginLeft: 20 }}>
            head
          </div>
          <div style={{ width: 1, height: 10, backgroundColor: PAL.pointer, marginLeft: 34, opacity: 0.6 }} />
        </div>
      )}

      {/* Node chain */}
      <div className="flex items-stretch gap-0 flex-wrap" style={{ rowGap: 16 }}>
        {items.map((val, i) => {
          const isHl = highlightIdx.includes(i);
          const isLast = i === items.length - 1 && overflow === 0;
          const nextVal = isLast ? 'null' : '→';

          return (
            <motion.div
              key={`${name}_ll_${i}`}
              className="flex items-center"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06, type: 'spring', stiffness: 280, damping: 20 }}
            >
              {/* Node box: value | next */}
              <div
                style={{
                  display: 'flex',
                  border: `1.5px solid ${isHl ? PAL.cellHL : i === 0 ? PAL.pointer + '80' : PAL.border}`,
                  borderRadius: 6,
                  overflow: 'hidden',
                  boxShadow: isHl ? '0 0 14px rgba(34,197,94,0.35)' : i === 0 ? '0 0 8px rgba(59,130,246,0.2)' : 'none',
                  transition: 'all 0.25s ease',
                  minWidth: 80,
                }}
              >
                {/* Value cell */}
                <div style={{
                  padding: '6px 12px',
                  backgroundColor: isHl ? PAL.cellHLBg : 'rgba(30,41,59,0.8)',
                  borderRight: `1px solid ${PAL.border}`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                  minWidth: 44,
                }}>
                  <span style={{ color: PAL.label, fontSize: 8, fontFamily: "'JetBrains Mono', monospace" }}>data</span>
                  <span style={{
                    color: isHl ? PAL.cellHL : PAL.text,
                    fontSize: 13,
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 700,
                  }}>
                    {String(val ?? 'null')}
                  </span>
                </div>
                {/* Next pointer cell */}
                <div style={{
                  padding: '6px 8px',
                  backgroundColor: 'rgba(15,23,42,0.9)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                  minWidth: 36,
                }}>
                  <span style={{ color: PAL.label, fontSize: 8, fontFamily: "'JetBrains Mono', monospace" }}>next</span>
                  <span style={{
                    color: isLast ? PAL.null : PAL.arrowColor,
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 600,
                  }}>
                    {isLast ? '∅' : '→'}
                  </span>
                </div>
              </div>

              {/* Arrow between nodes */}
              {!isLast && (
                <div style={{ display: 'flex', alignItems: 'center', padding: '0 2px' }}>
                  <div style={{ width: 16, height: 1.5, backgroundColor: PAL.arrowColor, position: 'relative' }}>
                    <div style={{
                      position: 'absolute', right: -1, top: '50%', transform: 'translateY(-50%)',
                      width: 0, height: 0,
                      borderLeft: `5px solid ${PAL.arrowColor}`,
                      borderTop: '3px solid transparent',
                      borderBottom: '3px solid transparent',
                    }} />
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}

        {/* Overflow node */}
        {overflow > 0 && (
          <motion.div
            className="flex items-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: items.length * 0.06 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '0 2px' }}>
              <div style={{ width: 16, height: 1.5, backgroundColor: PAL.arrowColor }} />
            </div>
            <div style={{
              color: PAL.dim, fontSize: 11, fontFamily: "'JetBrains Mono', monospace",
              padding: '4px 10px',
              border: `1px dashed ${PAL.border}`,
              borderRadius: 5,
              alignSelf: 'center',
            }}>
              +{overflow} more
            </div>
          </motion.div>
        )}

        {/* Null terminator */}
        {items.length > 0 && overflow === 0 && (
          <motion.div className="flex items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: items.length * 0.06 + 0.1 }}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '0 2px' }}>
              <div style={{ width: 16, height: 1.5, backgroundColor: PAL.arrowColor }} />
            </div>
            <div style={{
              color: PAL.null, fontSize: 11, fontFamily: "'JetBrains Mono', monospace",
              padding: '3px 8px',
              border: `1px solid ${PAL.null}44`,
              borderRadius: 4,
              backgroundColor: 'rgba(51,65,85,0.15)',
            }}>
              null
            </div>
          </motion.div>
        )}

        {items.length === 0 && (
          <div style={{ color: PAL.dim, fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>null (empty list)</div>
        )}
      </div>
    </div>
  );
}

// ─── HashMap ──────────────────────────────────────────────────────────────────

function MapVis({ name, data }: ArrayStruct) {
  const maxShow = 12;
  const items = data.slice(0, maxShow);
  const overflow = data.length - maxShow;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span style={{ color: PAL.label, fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>☰ <strong style={{ color: '#64748b' }}>{name}</strong></span>
        <span style={{ color: PAL.dim, fontSize: 9 }}>map</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((pair, i) => {
          const str = String(pair ?? '');
          const colonIdx = str.indexOf(':');
          const key = colonIdx >= 0 ? str.slice(0, colonIdx) : str;
          const val = colonIdx >= 0 ? str.slice(colonIdx + 1) : '';
          return (
            <motion.div key={`${name}_m_${i}`} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.03 }}
              style={{ border: `1.5px solid ${PAL.map}44`, borderRadius: 5, display: 'flex', overflow: 'hidden', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>
              <div style={{ padding: '3px 7px', backgroundColor: 'rgba(245,158,11,0.15)', color: PAL.map, fontWeight: 700 }}>{key}</div>
              <div style={{ padding: '3px 7px', color: PAL.text }}>{val}</div>
            </motion.div>
          );
        })}
        {overflow > 0 && <div style={{ color: PAL.dim, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", alignSelf: 'center' }}>+{overflow}</div>}
      </div>
    </div>
  );
}

// ─── Variable Cloud ───────────────────────────────────────────────────────────

function VarCloud({ variables, changedVar }: { variables: Record<string, string>; changedVar?: string }) {
  const entries = Object.entries(variables).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return null;
  const rows: [string, string][][] = [];
  for (let i = 0; i < Math.min(entries.length, 16); i += 4) rows.push(entries.slice(i, i + 4) as [string, string][]);

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, ri) => (
        <div key={ri} className="flex gap-2 flex-wrap">
          {row.map(([k, v]) => {
            const changed = k === changedVar;
            return (
              <motion.div key={k} layout
                animate={{ borderColor: changed ? PAL.cellHL : PAL.border, backgroundColor: changed ? PAL.cellHLBg : PAL.cell, scale: changed ? 1.06 : 1 }}
                transition={{ duration: 0.25 }}
                style={{ border: '1.5px solid', borderRadius: 6, padding: '5px 10px', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', minWidth: 68 }}>
                <span style={{ color: PAL.label, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", marginBottom: 2 }}>{k}</span>
                <span style={{ color: changed ? PAL.cellHL : (v === 'null' || v === '0' || v === 'false') ? PAL.dim : PAL.text, fontSize: 13, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>
                  {v}
                </span>
              </motion.div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── Main Canvas ──────────────────────────────────────────────────────────────

export default function VisualizationCanvas({ step }: { step: VisualizationStep }) {
  const structs = step.arrays as ArrayStruct[];
  const hasStructs = structs.length > 0;
  const varEntries = Object.entries(step.variables).filter(([, v]) => v !== undefined);
  const hasVars = varEntries.length > 0;

  const linkedStructs = structs.filter(s => s.type === 'linkedlist');
  const arrayStructs = structs.filter(s => s.type === 'array' || s.type === 'list' || s.type === 'set');
  const stackStructs = structs.filter(s => s.type === 'stack');
  const mapStructs = structs.filter(s => s.type === 'map');

  return (
    <div className="w-full h-full overflow-auto"
      style={{ background: PAL.bg, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <AnimatePresence mode="sync">

        {/* Variables only (no data structures) */}
        {hasVars && !hasStructs && (
          <motion.section key="varcloud" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div style={{ color: PAL.label, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.1em', marginBottom: 8 }}>VARIABLES</div>
            <VarCloud variables={step.variables} changedVar={step.changedVar} />
          </motion.section>
        )}

        {/* Linked Lists — FIRST because they're the main focus */}
        {linkedStructs.length > 0 && (
          <motion.section key="linked" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="flex flex-col gap-5">
            <div style={{ color: PAL.label, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.1em' }}>LINKED LISTS</div>
            {linkedStructs.map(s => <LinkedListVis key={s.name} {...s} />)}
          </motion.section>
        )}

        {/* Arrays / Lists */}
        {arrayStructs.length > 0 && (
          <motion.section key="arrays" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="flex flex-col gap-5">
            <div style={{ color: PAL.label, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.1em' }}>ARRAYS &amp; LISTS</div>
            {arrayStructs.map(s => <ArrayVis key={s.name} {...s} />)}
          </motion.section>
        )}

        {/* Stacks */}
        {stackStructs.length > 0 && (
          <motion.section key="stacks" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="flex gap-6 flex-wrap">
            <div className="w-full" style={{ color: PAL.label, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.1em' }}>STACKS</div>
            {stackStructs.map(s => <StackVis key={s.name} {...s} />)}
          </motion.section>
        )}

        {/* Maps */}
        {mapStructs.length > 0 && (
          <motion.section key="maps" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="flex flex-col gap-4">
            <div style={{ color: PAL.label, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.1em' }}>HASH MAPS</div>
            {mapStructs.map(s => <MapVis key={s.name} {...s} />)}
          </motion.section>
        )}

        {/* Mini variable strip when data structures are shown */}
        {hasStructs && hasVars && (
          <motion.section key="mini-vars" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div style={{ color: PAL.label, fontSize: 9, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.1em', marginBottom: 6 }}>LOCALS</div>
            <div className="flex flex-wrap gap-1.5">
              {varEntries.slice(0, 10).map(([k, v]) => {
                const changed = k === step.changedVar;
                return (
                  <motion.span key={k}
                    animate={{ color: changed ? PAL.cellHL : PAL.label }}
                    style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, background: changed ? PAL.cellHLBg : '#13161f', border: `1px solid ${changed ? PAL.cellHL + '44' : PAL.border}`, borderRadius: 4, padding: '2px 7px' }}>
                    <span style={{ color: PAL.label }}>{k}</span>
                    <span style={{ color: PAL.dim }}>=</span>
                    <span style={{ color: changed ? PAL.cellHL : PAL.text, fontWeight: 600 }}>{v}</span>
                  </motion.span>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* Empty state */}
        {!hasStructs && !hasVars && (
          <motion.div key="empty" className="flex flex-col items-center justify-center h-full gap-3"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div style={{ color: PAL.dim, fontSize: 36 }}>⬡</div>
            <p style={{ color: PAL.label, fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>No data to display yet</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
