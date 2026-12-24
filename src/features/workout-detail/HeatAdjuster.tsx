import { useStore } from '../../app/store';
import { Switch } from '../../components/controls';
import { WaterBar } from '../../components/Water';
import { heatSlowdown } from '../../domain/heat';
import { ShaveIce, Sun } from '../../theme/art';

/** Manual feels-like °C + humidity sliders → transparent pace softening (domain/heat.ts). */
export function HeatAdjuster({ enabled, onToggle }: { enabled: boolean; onToggle: (v: boolean) => void }) {
  const { state, setPrefs } = useStore();
  const { tempC, humidity } = state.prefs.heat;
  const adj = heatSlowdown(state.prefs.heat);
  return (
    <div className={`heat${enabled ? ' on' : ''}`}>
      <Switch
        id="heat-toggle"
        checked={enabled}
        onChange={onToggle}
        label="Heat & humidity adjust"
        hint={enabled ? adj.label : 'Soften paces in the Maui sun'}
      />
      {enabled && (
        <div className="heat-sliders">
          <label className="heat-row" htmlFor="heat-temp">
            <Sun size={20} />
            <span className="eyebrow">Feels like</span>
            <span className="num heat-val">{tempC}°C</span>
            <input id="heat-temp" type="range" min={0} max={40} step={1} value={tempC} onChange={(e) => setPrefs({ heat: { humidity, tempC: Number(e.target.value) } })} />
          </label>
          <label className="heat-row" htmlFor="heat-hum">
            <ShaveIce size={20} />
            <span className="eyebrow">Humidity</span>
            <span className="num heat-val">{humidity}%</span>
            <input id="heat-hum" type="range" min={0} max={100} step={5} value={humidity} onChange={(e) => setPrefs({ heat: { tempC, humidity: Number(e.target.value) } })} />
          </label>
          <WaterBar
            value={adj.slowdown / 0.15}
            height={14}
            tone={adj.effortMode ? '#ff7a59' : '#19c3d1'}
            label={`Heat slowdown ${Math.round(adj.slowdown * 100)}%`}
          />
          <p className="small muted">
            Formula: +0.6%/°C above 20°C, +0.1%/pt humidity above 60% (cap 15%). {adj.effortMode ? 'Pacing shifts to Zone 2 / RPE effort.' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
