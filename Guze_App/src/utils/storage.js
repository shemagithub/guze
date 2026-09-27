/**
 * Safe storage for Expo Go.
 * AsyncStorage v3 can throw "Native module is null" —
 * we use Expo-compatible v2.2.0 and fall back to memory if native fails.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const memory = new Map();
let nativeOk = true;
let probed = false;

async function probeNative() {
  if (!nativeOk) return false;
  try {
    await AsyncStorage.getItem('__guze_probe__');
    return true;
  } catch (e) {
    const msg = String(e?.message || e);
    if (msg.includes('Native module is null') || msg.includes('AsyncStorageError')) {
      nativeOk = false;
      console.warn('[storage] AsyncStorage unavailable — using memory fallback');
      return false;
    }
    // Other errors: still try native later
    return true;
  }
}

async function ensureReady() {
  if (!probed) {
    probed = true;
    await probeNative();
  }
}

export const storage = {
  async getItem(key) {
    await ensureReady();
    if (nativeOk) {
      try {
        return await AsyncStorage.getItem(key);
      } catch {
        nativeOk = false;
      }
    }
    return memory.has(key) ? memory.get(key) : null;
  },

  async setItem(key, value) {
    await ensureReady();
    const str = String(value);
    if (nativeOk) {
      try {
        await AsyncStorage.setItem(key, str);
        return;
      } catch {
        nativeOk = false;
      }
    }
    memory.set(key, str);
  },

  async removeItem(key) {
    await ensureReady();
    if (nativeOk) {
      try {
        await AsyncStorage.removeItem(key);
        return;
      } catch {
        nativeOk = false;
      }
    }
    memory.delete(key);
  },

  async multiRemove(keys) {
    await Promise.all(keys.map((k) => storage.removeItem(k)));
  },
};

export default storage;
