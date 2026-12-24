import { Droplets, Thermometer } from 'lucide-react';
import { useStore } from '../../app/store';
import { Switch } from '../../components/controls';
import { heatSlowdown } from '../../domain/heat';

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
        hint={enabled ? adj.label : 'Soften paces when it’s hot or sticky'}
      />
      {enabled && (
        <div className="heat-sliders">
          <label className="heat-row" htmlFor="heat-temp">
            <Thermometer size={16} />
            <span className="eyebrow">Feels like</span>
            <span className="num heat-val">{tempC}°C</span>
            <input id="heat-temp" type="range" min={0} max={40} step={1} value={tempC} onChange={(e) => setPrefs({ heat: { humidity, tempC: Number(e.target.value) } })} />
          </label>
          <label className="heat-row" htmlFor="heat-hum">
            <Droplets size={16} />
            <span className="eyebrow">Humidity</span>
            <span className="num heat-val">{humidity}%</span>
            <input id="heat-hum" type="range" min={0} max={100} step={5} value={humidity} onChange={(e) => setPrefs({ heat: { tempC, humidity: Number(e.target.value) } })} />
          </label>
          <div className={`heat-meter${adj.effortMode ? ' effort' : ''}`}>
            <span className="heat-fill" style={{ transform: `scaleX(${adj.slowdown / 0.15})` }} />
          </div>
          <p className="small muted">
            Formula: +0.6%/°C above 20°C, +0.1%/pt humidity above 60% (cap 15%). {adj.effortMode ? 'Pacing shifts to Zone 2 / RPE effort.' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
