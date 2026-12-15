import { Loader2 } from 'lucide-react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ title, message, confirmLabel = 'Delete', busy, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={busy ? () => {} : onClose} width={440}>
      <p className="confirm-text">{message}</p>
      <div className="modal-actions">
        <button className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn danger" onClick={onConfirm} disabled={busy}>
          {busy ? <><Loader2 className="spin" size={18} /> Working…</> : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
