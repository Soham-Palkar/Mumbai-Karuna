import Papa from 'papaparse';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '../firebase/config';

export async function uploadAndParseCSV(file: File, uid: string) {
  console.log("Starting CSV process for file:", file.name);
  
  // 1. Attempt upload to Storage (optional, don't block if rules are restrictive)
  let attachmentURL = null;
  try {
    const storageRef = ref(storage, `reports/${uid}/${Date.now()}_${file.name}`);
    console.log("Uploading to Storage...");
    await uploadBytes(storageRef, file);
    attachmentURL = await getDownloadURL(storageRef);
    console.log("Storage upload successful:", attachmentURL);
  } catch (error) {
    console.warn("Firebase Storage upload skipped or failed (likely rules or config):", error);
  }

  // 2. Parse CSV
  return new Promise<number>((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.toLowerCase().trim(),
      complete: async ({ data }: { data: any[] }) => {
        console.log(`Parsed ${data.length} rows from CSV.`);
        if (data.length === 0) {
          return resolve(0);
        }

        try {
          const writeBatch = [];
          for (const row of data) {
            // Map common aliases
            const title = row.title || row.Title || row.case_title || 'Untitled Need';
            const category = (row.category || 'food').toLowerCase();
            const area = row.area || row.Area || 'Unknown';
            const ward = row.ward || '';
            const priority = (row.priority || 'medium').toLowerCase();
            const status = row.status || 'new';
            const description = row.description || '';
            const lat = parseFloat(row.lat) || 19.076;
            const lng = parseFloat(row.lng) || 72.877;

            writeBatch.push(addDoc(collection(db, 'needs'), {
              title,
              category,
              area,
              ward,
              priority,
              status,
              description,
              lat,
              lng,
              reportedBy: uid,
              attachmentURL,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }));
          }
          
          console.log(`Saving ${writeBatch.length} records to Firestore...`);
          await Promise.all(writeBatch);
          console.log("CSV import completed successfully.");
          resolve(data.length);
        } catch (error) {
          console.error("Firestore batch save failed:", error);
          reject(error);
        }
      },
      error: (error: any) => {
        console.error("Papaparse error:", error);
        reject(error);
      },
    });
  });
}
