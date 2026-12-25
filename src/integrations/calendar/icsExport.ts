import { addDays, toBasic } from '../../domain/dates';
import { formatPaceRange } from '../../domain/pace';
import type { ResolvedWorkout } from '../../domain/resolve';
import { cheatSheet } from '../garmin/cheatSheet';

/**
 * iCalendar export. Events are ALL-DAY (`VALUE=DATE`) so they float with the
 * traveller: a Monday run stays on Monday in every timezone.
 */

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

/** RFC 5545 line folding at 75 octets (approximated by chars). */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join('\r\n');
}

function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function buildIcs(rs: ResolvedWorkout[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JustInTime//Running Plan//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:JustInTime Running Plan'];
  for (const r of rs) {
    if (r.effectiveStatus === 'skipped' || r.effectiveStatus === 'paused') continue;
    const p = r.prescription;
    const w = r.workout;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${w.id}@justintime`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${toBasic(w.date)}`,
      `DTEND;VALUE=DATE:${toBasic(addDays(w.date, 1))}`,
      `SUMMARY:${esc(`${r.effectiveStatus === 'completed' ? '✓ ' : ''}${p.title} · ${p.headline}`)}`,
      `DESCRIPTION:${esc(`${cheatSheet(p)}\n\nTarget: ${formatPaceRange(p.primaryPace)} · ${p.zone}\n${p.why}`)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
