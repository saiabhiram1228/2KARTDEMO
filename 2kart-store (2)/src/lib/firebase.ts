import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  writeBatch
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { INITIAL_PRODUCTS, Product } from '../data/productsData';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validation check on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or network status.");
    }
  }
}
testConnection();

/**
 * Automatically seeds the product catalog into Firestore if it is empty.
 * This ensures that product management actually works dynamically in Firestore!
 */
export async function seedProductsIfNeeded(): Promise<Product[]> {
  const productsCol = collection(db, 'products');
  try {
    const snapshot = await getDocs(productsCol);
    
    // Check if we need to migrate/re-seed the new dataset (must check total count of 3248 and price of doc 1 is 7.5, and chopper has images)
    const doc1 = snapshot.docs.find(d => d.id === "1")?.data() as Product | undefined;
    const chopperDoc = snapshot.docs.find(d => d.id === "chopper-16-1")?.data() as Product | undefined;
    const needsMigration = !doc1 || 
                           doc1.name !== "8*5*2.5 INCH 3 Ply Brown Packing Corrugated Box" || 
                           doc1.price !== 7.5 || 
                           snapshot.size !== 3248 || 
                           !chopperDoc || 
                           !chopperDoc.images || 
                           chopperDoc.images.length === 0;
    
    if (snapshot.empty || needsMigration) {
      console.log("Seeding or migrating products to Firestore...");
      
      // If there are existing documents, delete them in batches to stay within Firestore limits (max 500 operations per batch)
      if (!snapshot.empty) {
        console.log("Purging old product data...");
        const docs = snapshot.docs;
        const BATCH_SIZE = 400;
        for (let i = 0; i < docs.length; i += BATCH_SIZE) {
          const chunk = docs.slice(i, i + BATCH_SIZE);
          const deleteBatch = writeBatch(db);
          chunk.forEach(d => {
            deleteBatch.delete(d.ref);
          });
          await deleteBatch.commit();
        }
        console.log("Old product data removed.");
      }
      
      // Seed new products using chunked write batches to stay under the 500-limit per batch
      const BATCH_SIZE = 400;
      for (let i = 0; i < INITIAL_PRODUCTS.length; i += BATCH_SIZE) {
        const chunk = INITIAL_PRODUCTS.slice(i, i + BATCH_SIZE);
        const batch = writeBatch(db);
        for (const prod of chunk) {
          const docRef = doc(db, 'products', prod.id);
          batch.set(docRef, prod);
        }
        await batch.commit();
        console.log(`Seeded products chunk from ${i} to ${Math.min(i + BATCH_SIZE, INITIAL_PRODUCTS.length)} successfully.`);
      }
      console.log("Product seeding successful!");
      return INITIAL_PRODUCTS;
    } else {
      const activeProducts: Product[] = [];
      snapshot.forEach(d => {
        activeProducts.push(d.data() as Product);
      });
      // Sort products by numeric ID ascending
      return activeProducts.sort((a,b) => Number(a.id) - Number(b.id));
    }
  } catch (error) {
    console.error("Failed to seed or load products from Firestore; falling back to local files.", error);
    return INITIAL_PRODUCTS;
  }
}
