import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { LoadMode } from '../engine/load.js';
import { switchLoadMode } from '../appActions.js';

const MODE_OPTIONS = [
  { mode: LoadMode.ConstantResistance, badge: 'Ω', label: 'Constant Resistance', field: 'ohms', unit: 'Ω', step: '0.1', fallback: 1.2 },
  { mode: LoadMode.ConstantPower, badge: 'W', label: 'Constant Power', field: 'targetWatts', unit: 'W', step: '1', fallback: 120 },
  { mode: LoadMode.ConstantCurrent, badge: 'A', label: 'Constant Current', field: 'targetAmps', unit: 'A', step: '0.1', fallback: 10 },
];

export function DcLoadNode({ data }) {
  const amps = data.amps ?? 0;
  const volts = data.volts ?? 0;
  const liveWatts = volts * amps;
  const temp = data.temp ?? 25;
  const isOvervoltage = Boolean(data.overvoltage);
  const isBurned = Boolean(data.burned);
  const isActive = amps > 0 && !isBurned;

  const activeMode = data.mode ?? LoadMode.ConstantResistance;
  const modeConfig = MODE_OPTIONS.find((opt) => opt.mode === activeMode) ?? MODE_OPTIONS[0];
  const primaryValue =
    activeMode === LoadMode.ConstantResistance
      ? (data.ohms ?? (data.watts > 0 ? ((data.nominalVolts ?? 12) ** 2) / data.watts : 10))
      : (data[modeConfig.field] ?? modeConfig.fallback);

  const handleModeChange = (nextMode) => {
    if (isBurned || nextMode === activeMode) return;
    data.onUpdate?.(switchLoadMode(data, nextMode));
  };

  const updatePrimary = (event) => {
    const val = Number(event.target.value) || 0;
    if (activeMode === LoadMode.ConstantResistance) {
      data.onUpdate?.({ mode: LoadMode.ConstantResistance, ohms: val });
    } else {
      data.onUpdate?.({ [modeConfig.field]: val });
    }
  };

    const updateMaxVolts = (event) => {
    const val = Number(event.target.value) || 0;
    data.onUpdate?.({ nominalVolts: val });
  };


  const handleRepair = () => data.onUpdate?.({ burned: false, overvoltage: false, temp: 25 });

  let borderColor = '#475569';
  if (isBurned) borderColor = '#7f1d1d';
  else if (isOvervoltage) borderColor = '#ef4444';
  else if (isActive) borderColor = '#10b981';

  return (
    <div
      style={{
        background: isBurned ? '#1c1917' : '#1e293b',
        color: '#f8fafc',
        border: `2px solid ${borderColor}`,
        boxShadow: isOvervoltage ? '0 0 14px rgba(239, 68, 68, 0.55)' : 'none',
        borderRadius: '8px',
        padding: '12px',
        position: 'relative',
        minWidth: '195px',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <button
        className="nodrag"
        onClick={data.onDelete}
        title="Delete load"
        style={{ position: 'absolute', top: '5px', right: '7px', border: 0, background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: '18px' }}
      >
        ×
      </button>

      <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #334155', paddingBottom: '4px' }}>
        DC Load
      </div>

      {/* Mode Switcher (Ohms / Watts / Amps) */}
      <div
        className="nodrag"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '4px',
          marginBottom: '8px',
          background: '#0f172a',
          padding: '3px',
          borderRadius: '5px',
          border: '1px solid #334155',
        }}
      >
        {MODE_OPTIONS.map((opt) => {
          const selected = opt.mode === activeMode;
          return (
            <button
              key={opt.mode}
              type="button"
              disabled={isBurned}
              onClick={() => handleModeChange(opt.mode)}
              title={opt.label}
              style={{
                border: 'none',
                borderRadius: '4px',
                padding: '3px 0',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: isBurned ? 'not-allowed' : 'pointer',
                background: selected ? '#3b82f6' : 'transparent',
                color: selected ? '#ffffff' : '#94a3b8',
              }}
            >
              {opt.badge}
            </button>
          );
        })}
      </div>

      {isBurned && (
        <div
          style={{
            background: '#450a0a',
            color: '#fca5a5',
            border: '1px solid #ef4444',
            borderRadius: '5px',
            padding: '6px 8px',
            marginBottom: '8px',
            fontSize: '12px',
            fontWeight: 'bold',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <span>🔥 BURNED OUT (OPEN)</span>
          <button
            className="nodrag"
            onClick={handleRepair}
            style={{
              background: '#ef4444',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              padding: '4px 8px',
              fontSize: '11px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            🔧 Repair / Reset
          </button>
        </div>
      )}

      {!isBurned && isOvervoltage && (
        <div
          style={{
            background: '#7c2d12',
            color: '#fed7aa',
            border: '1px solid #f97316',
            borderRadius: '5px',
            padding: '4px 8px',
            marginBottom: '8px',
            fontSize: '12px',
            fontWeight: 'bold',
          }}
        >
          ⚠️ OVERVOLTAGE ({Math.round(temp)}°C)
        </div>
      )}

      <div style={{ fontSize: '14px', color: '#94a3b8' }}>
        {modeConfig.label}:{' '}
        <input
          className="nodrag"
          type="number"
          min="0"
          step={modeConfig.step}
          disabled={isBurned}
          value={primaryValue}
          onChange={updatePrimary}
          style={{ width: '60px', color: '#f8fafc', background: '#334155', border: '1px solid #64748b', borderRadius: '3px' }}
        />
        {modeConfig.unit}
      </div>
            <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>
        Max Volts:{' '}
        <input
          className="nodrag"
          type="number"
          min="0"
          step="0.1"
          disabled={isBurned}
          value={data.nominalVolts ?? 12}
          onChange={updateMaxVolts}
          style={{ width: '58px', color: '#f8fafc', background: '#334155', border: '1px solid #64748b', borderRadius: '3px' }}
        />
        V
      </div>

      <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '6px' }}>
        Input: <strong style={{ color: isOvervoltage ? '#ef4444' : isActive ? '#fbbf24' : '#f8fafc' }}>{volts.toFixed(1)}V</strong>
      </div>
      <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>
        Draw: <strong style={{ color: isActive ? '#10b981' : '#f8fafc' }}>{amps.toFixed(1)}A</strong>
      </div>
      <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>
        Power: <strong style={{ color: isActive ? '#38bdf8' : '#f8fafc' }}>{liveWatts.toFixed(0)}W</strong>
      </div>

      {/* Positive Terminal */}
      <div style={{ position: 'relative', marginTop: '12px', textAlign: 'left', fontSize: '12px', color: '#f87171' }}>
        <Handle
          type="source"
          position={Position.Left}
          id="pos"
          style={{ background: '#ef4444', width: '10px', height: '10px', left: '-17px' }}
        />
        <span>+ POS</span>
      </div>

      {/* Negative Terminal */}
      <div style={{ position: 'relative', marginTop: '8px', textAlign: 'left', fontSize: '12px', color: '#60a5fa' }}>
        <Handle
          type="source"
          position={Position.Left}
          id="neg"
          style={{ background: '#3b82f6', width: '10px', height: '10px', left: '-17px' }}
        />
        <span>- NEG</span>
      </div>
    </div>
  );
}
