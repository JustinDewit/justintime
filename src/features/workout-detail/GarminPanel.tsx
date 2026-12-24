import { CalendarPlus, Check, ClipboardCopy, Download, Info, TriangleAlert, Watch } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../app/store';
import { formatShort, planWeekDates } from '../../domain/dates';
import type { ResolvedWorkout } from '../../domain/resolve';
import type { Prescription } from '../../domain/types';
import { buildIcs } from '../../integrations/calendar/icsExport';
import { cheatSheet } from '../../integrations/garmin/cheatSheet';
import { encodeWorkoutFit, fitFileName, verifyFit } from '../../integrations/garmin/fitExport';
import { deliverFile } from '../../lib/deliver';
import { sfx } from '../../theme/sound';

/** Garmin bridge: .fit export, honest import guidance, cheat sheet, .ics. */
export function GarminPanel({ r, p }: { r: ResolvedWorkout; p: Prescription }) {
  const { state, resolved, notify } = useStore();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const sheet = cheatSheet(p, formatShort(r.workout.date));

  const downloadFit = async () => {
    setError(null);
    try {
      const bytes = encodeWorkoutFit(p, p.title);
      const check = verifyFit(bytes);
      if (!check.ok) throw new Error(`Self-check failed: ${check.errors.join(', ') || 'no steps decoded'}`);
      const res = await deliverFile(bytes as BlobPart, fitFileName(p.title, r.workout.date), 'application/vnd.ant.fit', { title: p.title });
      if (res !== 'cancelled') {
        sfx('export');
        notify(`.fit ready · ${check.steps} steps`);
      }
    } catch (err) {
      sfx('error');
      setError((err as Error).message);
    }
  };

  const copy = async () => {
    sfx('tap');
    try {
      await navigator.clipboard.writeText(sheet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const sel = window.getSelection();
      const pre = document.getElementById('cheat-pre');
      if (sel && pre) {
        const range = document.createRange();
        range.selectNodeContents(pre);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      notify('Text selected — long-press to copy');
    }
  };

  const weekIcs = async () => {
    const dates = planWeekDates(state.settings.startDate, r.workout.week);
    const rs = resolved.filter((x) => x.workout.date >= dates[0] && x.workout.date <= dates[6]);
    sfx('export');
    await deliverFile(buildIcs(rs), `justintime-week-${r.workout.week}.ics`, 'text/calendar', { title: `Week ${r.workout.week}` });
  };

  return (
    <section className="garmin" aria-labelledby="garmin-h">
      <h3 id="garmin-h" className="eyebrow">
        <Watch size={14} /> Garmin &amp; calendar
      </h3>

      <div className="garmin-actions">
        <button className="btn sm" onClick={downloadFit} id="fit-download">
          <Download size={14} /> Workout .fit
        </button>
        <button className="btn sm" onClick={weekIcs} id="ics-week">
          <CalendarPlus size={14} /> Week .ics
        </button>
      </div>

      {error && (
        <p className="garmin-error" role="alert">
          <TriangleAlert size={14} /> FIT export failed — {error}. Use the cheat sheet below instead.
        </p>
      )}

      <p className="garmin-note">
        <Info size={15} />
        <span>
          Reality check: the Garmin Connect <b>phone app can’t import .fit workouts</b>. Import on the Garmin Connect <b>website</b> (Training &amp; Planning →
          Workouts → Import) or copy via USB to <code>GARMIN/NewFiles</code>. No laptop in Maui? Use the cheat sheet.
        </span>
      </p>

      <div className="cheat">
        <div className="cheat-head">
          <span className="eyebrow">Watch entry cheat sheet</span>
          <button className="btn sm lagoon" onClick={copy} id="cheat-copy">
            {copied ? <Check size={14} /> : <ClipboardCopy size={14} />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre id="cheat-pre" className="num">
          {sheet}
        </pre>
      </div>
    </section>
  );
}
