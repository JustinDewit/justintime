/**
 * Shared "get a file off the phone" helper: Web Share (Drive/Files/Gmail in two
 * taps on Android) with a classic download fallback on desktop.
 *
 * Chrome on Android only shares an allow-list of extensions (.txt yes, .json /
 * .fit / .ics no). When the original file is rejected we optionally retry with a
 * text/plain twin (`name.json.txt`) — the importer accepts both.
 */
export type DeliverResult = 'shared' | 'downloaded' | 'cancelled';

type ShareNav = Navigator & { canShare?: (d: ShareData) => boolean };

async function tryShare(file: File, title: string): Promise<DeliverResult | null> {
  const nav = navigator as ShareNav;
  if (!nav.share || !nav.canShare?.({ files: [file] })) return null;
  try {
    await nav.share({ files: [file], title });
    return 'shared';
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') return 'cancelled';
    return null;
  }
}

export async function deliverFile(
  data: BlobPart,
  filename: string,
  mime: string,
  opts: { title?: string; preferShare?: boolean; textTwin?: boolean } = {},
): Promise<DeliverResult> {
  const file = new File([data], filename, { type: mime });
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const title = opts.title ?? filename;
  if (opts.preferShare ?? touch) {
    const res = (await tryShare(file, title)) ?? (opts.textTwin ? await tryShare(new File([data], `${filename}.txt`, { type: 'text/plain' }), title) : null);
    if (res) return res;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
