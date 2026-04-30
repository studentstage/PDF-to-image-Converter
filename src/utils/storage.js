import { openDB } from 'idb';

/**
 * Initialize IndexedDB database
 * @returns {Promise<IDBDatabase>}
 */
async function initDB() {
  return openDB('PDFConverterDB', 1, {
    upgrade(db) {
      // Create object store for recent files
      if (!db.objectStoreNames.contains('recentFiles')) {
        db.createObjectStore('recentFiles');
      }
    },
  });
}

/**
 * Save data to IndexedDB
 * @param {string} key - The key to store data under
 * @param {*} data - The data to store
 */
export async function saveToIndexedDB(key, data) {
  try {
    const db = await initDB();
    await db.put('recentFiles', data, key);
  } catch (error) {
    console.error('Error saving to IndexedDB:', error);
    throw error;
  }
}

/**
 * Get data from IndexedDB
 * @param {string} key - The key to retrieve data from
 * @returns {*} The stored data
 */
export async function getFromIndexedDB(key) {
  try {
    const db = await initDB();
    return await db.get('recentFiles', key);
  } catch (error) {
    console.error('Error getting from IndexedDB:', error);
    return null;
  }
}

/**
 * Delete data from IndexedDB
 * @param {string} key - The key to delete
 */
export async function deleteFromIndexedDB(key) {
  try {
    const db = await initDB();
    await db.delete('recentFiles', key);
  } catch (error) {
    console.error('Error deleting from IndexedDB:', error);
    throw error;
  }
}

/**
 * Clear all data from IndexedDB
 */
export async function clearIndexedDB() {
  try {
    const db = await initDB();
    await db.clear('recentFiles');
  } catch (error) {
    console.error('Error clearing IndexedDB:', error);
    throw error;
  }
}