const DB_NAME = 'wallethub_offline_db';
const DB_VERSION = 1;
const STORE_PENDING = 'pending_transactions';
const STORE_SNAPSHOTS = 'cached_snapshots';

function openOfflineDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_PENDING)) {
        const store = db.createObjectStore(STORE_PENDING, { keyPath: 'client_id' });
        store.createIndex('user_id', 'user_id', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'key' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
  });
}

export function generateClientId() {
  const rand = Math.random().toString(36).slice(2, 10);
  return `offline-${Date.now()}-${rand}`;
}

export async function enqueueOfflineTransaction(userId, payload) {
  const db = await openOfflineDb();
  const item = {
    client_id: payload.client_id || generateClientId(),
    user_id: Number(userId),
    wallet_id: Number(payload.wallet_id),
    category_id: Number(payload.category_id),
    type: payload.type,
    amount: Number(payload.amount),
    transaction_date: payload.transaction_date,
    note: payload.note || '',
    wallet_name: payload.wallet_name || 'Dompet',
    wallet_type: payload.wallet_type || 'cash',
    category_name: payload.category_name || 'Kategori',
    category_icon: payload.category_icon || 'receipt',
    category_color: payload.category_color || '#2563eb',
    created_at: new Date().toISOString(),
    is_offline_pending: true,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    tx.objectStore(STORE_PENDING).put(item);
    tx.oncomplete = () => {
      db.close();
      resolve(item);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getPendingTransactions(userId) {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING, 'readonly');
      const req = tx.objectStore(STORE_PENDING).getAll();
      req.onsuccess = () => {
        db.close();
        const all = Array.isArray(req.result) ? req.result : [];
        const filtered = userId
          ? all.filter((item) => Number(item.user_id) === Number(userId))
          : all;
        filtered.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
        resolve(filtered);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function removePendingTransactions(clientIds) {
  if (!Array.isArray(clientIds) || clientIds.length === 0) return;
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    const store = tx.objectStore(STORE_PENDING);
    clientIds.forEach((id) => store.delete(id));
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveSnapshot(key, data) {
  try {
    const db = await openOfflineDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      tx.objectStore(STORE_SNAPSHOTS).put({
        key,
        data,
        updated_at: new Date().toISOString(),
      });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore snapshot storage failures quietly
  }
}

export async function getSnapshot(key, fallback = null) {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const req = tx.objectStore(STORE_SNAPSHOTS).get(key);
      req.onsuccess = () => {
        db.close();
        resolve(req.result ? req.result.data : fallback);
      };
      req.onerror = () => {
        db.close();
        resolve(fallback);
      };
    });
  } catch {
    return fallback;
  }
}
