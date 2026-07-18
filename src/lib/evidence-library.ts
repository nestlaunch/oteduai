export type JournalArticle = {
  id: string;
  title: string;
  authors: string;
  publication: string;
  year: string;
  doiOrUrl: string;
  topic: string;
  evidenceNote: string;
  fileName: string;
  fileSize: number;
  file: Blob;
  teamLabel: string;
  addedAt: string;
};

const DATABASE_NAME = "ot-clinical-reasoning-evidence";
const STORE_NAME = "journal-articles";

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open the evidence library."));
  });
}

export async function listJournalArticles() {
  const database = await openDatabase();
  return new Promise<JournalArticle[]>((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
    request.onsuccess = () => {
      database.close();
      resolve((request.result as JournalArticle[]).sort((left, right) => right.addedAt.localeCompare(left.addedAt)));
    };
    request.onerror = () => {
      database.close();
      reject(request.error ?? new Error("Could not read the evidence library."));
    };
  });
}

export async function saveJournalArticle(article: JournalArticle) {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(article);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Could not save the journal article."));
    };
  });
}

export async function deleteJournalArticle(id: string) {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Could not remove the journal article."));
    };
  });
}
