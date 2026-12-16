import { useRef, useState } from 'react';
import { ArchiveRestore, Download } from 'lucide-react';
import { Dialog, type DialogAction } from '../../ui';
import {
  BackupError, backupFileName, describeBackup, makeBackup, parseBackup, restoreBackup, type Backup,
} from '../../model/backup';

type Pending =
  | { kind: 'confirm'; backup: Backup }
  | { kind: 'message'; title: string; message: string };

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

/** Back up every save to a file, and restore saves from such a file. */
export function BackupSection() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const backUp = () => {
    const b = makeBackup(localStorage);
    download(JSON.stringify(b, null, 1), backupFileName());
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPending({ kind: 'confirm', backup: parseBackup(await file.text()) });
    } catch (e) {
      setPending({ kind: 'message', title: 'Can’t restore', message: e instanceof BackupError ? e.message : 'The file couldn’t be read.' });
    }
  };

  const restore = (b: Backup, mode: 'replace' | 'merge') => {
    try {
      restoreBackup(localStorage, b, mode);
    } catch {
      setPending({ kind: 'message', title: 'Can’t restore', message: 'There isn’t enough storage space on this device. Nothing was changed.' });
      return;
    }
    // The stores read their saves when the app starts.
    location.reload();
  };

  let dialog = null;
  if (pending?.kind === 'message') {
    dialog = <Dialog title={pending.title} message={pending.message} actions={[{ label: 'OK', role: 'cancel' }]} onClose={() => setPending(null)} />;
  } else if (pending?.kind === 'confirm') {
    const b = pending.backup;
    const here = makeBackup(localStorage);
    const hasSaves = here.campaigns.length > 0 || here.savedGame != null;
    const when = formatDate(b.exportedAt);
    const what = `This backup${when ? ` from ${when}` : ''} has ${describeBackup(b)}.`;
    const actions: DialogAction[] = hasSaves
      ? [
          { label: 'Add to My Saves', onSelect: () => restore(b, 'merge') },
          { label: 'Replace My Saves', role: 'destructive', onSelect: () => restore(b, 'replace') },
          { label: 'Cancel', role: 'cancel' },
        ]
      : [
          { label: 'Restore', onSelect: () => restore(b, 'replace') },
          { label: 'Cancel', role: 'cancel' },
        ];
    const message = hasSaves
      ? `${what} This device has ${describeBackup(here)}. Add keeps them, and where a campaign is in both, keeps the copy played last. Replace deletes them and can’t be undone.`
      : what;
    dialog = <Dialog title="Restore this backup?" message={message} actions={actions} onClose={() => setPending(null)} />;
  }

  return (
    <section className="stack gap10" aria-label="Backup">
      <div className="sidebar-heading">Backup</div>
      <button className="menu-tile" onClick={backUp}>
        <span className="mt-icon" style={{ background: 'var(--frame-light)' }}><Download size={22} /></span>
        <span className="flex1"><div className="mt-title">Back up saves</div><div className="mt-sub">Download your campaigns and saved game as a file, to keep or move to another device.</div></span>
      </button>
      <button className="menu-tile" onClick={() => input.current?.click()}>
        <span className="mt-icon" style={{ background: 'var(--frame-light)' }}><ArchiveRestore size={22} /></span>
        <span className="flex1"><div className="mt-title">Restore from backup</div><div className="mt-sub">Open a backup file. You choose whether to add it to your saves or replace them.</div></span>
      </button>
      <input ref={input} type="file" accept=".json,application/json" hidden
        onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
      {dialog}
    </section>
  );
}
