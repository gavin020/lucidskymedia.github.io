const DATABASE = "gk-motion-workbench";
let access;

function database() {
  access ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("work");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return access;
}

export async function storage(key, action = "get", value) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("work", action === "get" ? "readonly" : "readwrite");
    const store = transaction.objectStore("work");
    const request = action === "put" ? store.put(value, key) : store[action](key);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error || request.error);
  });
}

export function packProject(project, assets) {
  let offset = 0;
  const manifest = { version: 1, project, assets: assets.map(asset => {
    const entry = { id: asset.id, name: asset.name, type: asset.blob.type, kind: asset.kind,
      duration: asset.duration, offset, length: asset.blob.size };
    offset += entry.length;
    return entry;
  }) };
  const manifestBytes = new TextEncoder().encode(JSON.stringify(manifest));
  const header = new Uint8Array(8);
  header.set([71, 75, 77, 49]); // GKM1
  new DataView(header.buffer).setUint32(4, manifestBytes.length);
  return new Blob([header, manifestBytes, ...assets.map(asset => asset.blob)], { type: "application/octet-stream" });
}

export async function unpackProject(file, maxBytes) {
  if (file.size < 8 || file.size > maxBytes + 1_000_000) throw new Error("Dit projectbestand is ongeldig of te groot.");
  const header = new DataView(await file.slice(0, 8).arrayBuffer());
  const length = header.getUint32(4);
  if (header.getUint32(0) !== 0x474b4d31 || length > 500_000 || length > file.size - 8) {
    throw new Error("Kies een opgeslagen .gkmotion-project.");
  }
  const manifest = JSON.parse(await file.slice(8, 8 + length).text());
  if (manifest.version !== 1 || !Array.isArray(manifest.assets) || manifest.assets.length > 24) {
    throw new Error("Deze projectversie wordt niet ondersteund.");
  }
  let end = 0;
  const assets = manifest.assets.map(asset => {
    if (!Number.isInteger(asset.offset) || asset.offset !== end || !Number.isInteger(asset.length) ||
        asset.length < 1 || typeof asset.type !== "string" || typeof asset.name !== "string" ||
        end + asset.length + 8 + length > file.size) throw new Error("Het projectbestand is beschadigd.");
    end += asset.length;
    return { ...asset, blob: file.slice(8 + length + asset.offset, 8 + length + end, asset.type) };
  });
  if (8 + length + end !== file.size || end > maxBytes) throw new Error("Het projectbestand is beschadigd of te groot.");
  return { project: manifest.project, assets };
}
