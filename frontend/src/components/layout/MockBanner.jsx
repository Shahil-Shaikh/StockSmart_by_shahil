import { FlaskConical } from 'lucide-react';
import { USE_MOCK } from '../../api/client.js';
import { tokenStore } from '../../api/tokenStore.js';
import { clearDemoData, seedDemoData } from '../../api/mock/mockServer.js';

export default function MockBanner() {
  if (!USE_MOCK) return null;
  const run = (fn) => { fn(tokenStore.get()); window.location.reload(); };
  return (
    <div className="mock-banner" role="note">
      <FlaskConical size={17} />
      <span><strong>Demo mode.</strong> Products, stock and sales are saved in this browser only, until the backend is connected.</span>
      <div className="mock-actions">
        <button className="btn sm" onClick={() => run(seedDemoData)}>Load demo data</button>
        <button className="btn sm" onClick={() => run(clearDemoData)}>Clear</button>
      </div>
    </div>
  );
}
