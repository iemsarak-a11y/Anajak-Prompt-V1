import { unwrap, wrap } from '../idb.js';
import type { Prompt, NewPrompt } from '../types';

const DB_NAME = 'PromptVaultDB';
const STORE_NAME = 'prompts';
const DB_VERSION = 1;

// This holds the promise that resolves to the wrapped DB instance.
let dbPromise: Promise<any> | null = null;

const initDB = () => {
  if (dbPromise) {
    return dbPromise;
  }

  // The provided `idb.js` library has a bug where `openDB` returns a
  // generic proxy that cannot be unwrapped correctly, leading to "Illegal invocation" errors.
  // To fix this, we bypass the library's `openDB` and use the native
  // `indexedDB.open` API directly. We then use the library's `wrap` utility
  // to create a compatible object that the rest of this service file can `unwrap`
  // to get the true, raw database instance.
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(wrap(request.result));
    };

    request.onerror = () => {
      console.error('Database error:', request.error);
      reject(request.error);
    };

    request.onblocked = () => {
      console.warn('Database is blocked. Please close other tabs with this app open.');
    };
  });

  return dbPromise;
};


export const getPrompts = async (): Promise<Prompt[]> => {
  const db = await initDB();

  // The idb.js library's helper methods can be unreliable due to proxy-related issues.
  // To ensure stability, we use the raw IndexedDB API via a manual transaction.
  const rawDb = unwrap(db);
  const tx = rawDb.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const request = store.getAll();

  return new Promise<Prompt[]>((resolve, reject) => {
    tx.oncomplete = () => {
      const prompts: Prompt[] = request.result;
      // Sort by most recent first for display purposes
      resolve(prompts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

export const savePrompt = async (promptData: NewPrompt): Promise<Prompt> => {
  const db = await initDB();
  const newPrompt: Prompt = {
    ...promptData,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  
  const rawDb = unwrap(db);
  const tx = rawDb.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).add(newPrompt);

  return new Promise<Prompt>((resolve, reject) => {
    tx.oncomplete = () => resolve(newPrompt);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

export const updatePrompt = async (updatedPrompt: Prompt): Promise<Prompt> => {
  const db = await initDB();
  const rawDb = unwrap(db);
  const tx = rawDb.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).put(updatedPrompt);

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

  return updatedPrompt;
};

export const deletePrompt = async (id: string): Promise<void> => {
  const db = await initDB();
  const rawDb = unwrap(db);
  const tx = rawDb.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).delete(id);
  
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

export const importPrompts = async (newPrompts: NewPrompt[]): Promise<void> => {
  const db = await initDB();
  
  // To ensure stability, we unwrap the database to get the raw IDBDatabase 
  // instance and use the native IndexedDB API for this bulk operation.
  const rawDb = unwrap(db);
  const tx = rawDb.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);

  const transformedPrompts: Prompt[] = newPrompts.map((p) => ({
    ...p,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  }));

  // Queue all the 'add' operations within the transaction.
  transformedPrompts.forEach(p => {
    store.add(p); // This returns an IDBRequest, but we don't need to await each one.
  });
  
  // Return a promise that resolves when the transaction completes, or rejects if it fails.
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};