import { useRef, useState } from 'react';
import { DatabaseBackup, Upload, Download } from 'lucide-react';

const PREFIX = 'pipeline_inmobiliario_';

interface Props {
  onClose: () => void;
}

function backupKeys(): string[] {
  return Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));
}

export default function BackupModal({ onClose }: Props) {
  const [status, setStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const keys = backupKeys();

  function handleExport() {
    const dump: Record<string, string> = {};
    keys.forEach((k) => { dump[k] = localStorage.getItem(k) ?? ''; });
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pipeline-inmobiliario-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus(`Descargado — ${keys.length} secciones de datos.`);
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Record<string, string>;
        const entries = Object.entries(parsed).filter(([k]) => k.startsWith(PREFIX));
        if (!entries.length) {
          setStatus('Ese archivo no tiene datos de esta app.');
          return;
        }
        if (!window.confirm(`Esto va a reemplazar ${entries.length} secciones de datos por las del backup. ¿Seguro?`)) {
          return;
        }
        entries.forEach(([k, v]) => localStorage.setItem(k, v));
        setStatus('Restaurado — recargando…');
        setTimeout(() => window.location.reload(), 600);
      } catch {
        setStatus('No se pudo leer el archivo. ¿Es un backup exportado desde acá?');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="dialog-backdrop">
      <div className="dialog" style={{ maxWidth: 460 }}>
        <div className="dialog-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <DatabaseBackup size={22} />
          Backup y restauración
        </div>

        <p style={{ fontSize: 14, color: 'var(--color-neutral-700)', marginTop: 0 }}>
          Todos tus datos viven solo en este navegador/dispositivo. Descargá un backup de vez en cuando —
          si se borra el caché o cambiás de celu, es la única forma de no perder todo.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <button className="btn btn-primary" onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
            <Download size={16} /> Descargar backup (.json)
          </button>
          <button className="btn btn-secondary" onClick={handleImportClick} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
            <Upload size={16} /> Restaurar desde un backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
          />
        </div>

        {status && (
          <p style={{ fontSize: 13, color: 'var(--color-primary-700)', marginTop: 'var(--space-3)', marginBottom: 0 }}>{status}</p>
        )}

        <p style={{ fontSize: 11, color: 'var(--color-neutral-500)', marginTop: 'var(--space-4)', marginBottom: 0 }}>
          Incluye: operaciones, clientes, finanzas, metas, buscador y calendarios guardados en este dispositivo.
          Restaurar reemplaza todo lo que tengas cargado ahora — no se puede deshacer.
        </p>

        <div className="dialog-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
