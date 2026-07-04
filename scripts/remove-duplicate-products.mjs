/**
 * Removes duplicate products from Firestore.
 * Pass 1: exact brand + name
 * Pass 2: same imageUrl, or same base name where one lacks brand (old imports)
 * Usage: node scripts/remove-duplicate-products.mjs <admin-email> <admin-password>
 */
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  getFirestore,
  collection,
  getDocs,
  deleteDoc,
  doc
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCV2hwjehplhjqC0PNNSmvkiGLbrbhtpe8',
  authDomain: 'angularproject-c37c1.firebaseapp.com',
  projectId: 'angularproject-c37c1',
  storageBucket: 'angularproject-c37c1.firebasestorage.app',
  messagingSenderId: '694341133970',
  appId: '1:694341133970:web:0e5ca42e4fc35c7fd8e84b'
};

function exactKey(data) {
  const brand = (data.brand ?? '').trim().toLowerCase();
  const name = (data.name ?? '').trim().toLowerCase();
  return `exact:${brand}|${name}`;
}

function baseName(name = '') {
  return name
    .replace(/\s+גברים$/i, '')
    .replace(/\s+-\s+.+$/i, '')
    .trim()
    .toLowerCase();
}

function scoreProduct(data) {
  let score = 0;
  if (data.brand) score += 10;
  if ((data.name ?? '').includes('גברים')) score += 2;
  if (data.imageUrl) score += 1;
  return score;
}

async function deleteDuplicates(items, reason) {
  if (items.length <= 1) {
    return 0;
  }

  const sorted = [...items].sort((a, b) => scoreProduct(b.data) - scoreProduct(a.data));
  const keep = sorted[0];
  let deleted = 0;

  for (const duplicate of sorted.slice(1)) {
    await deleteDoc(doc(db, 'products', duplicate.id));
    deleted += 1;
    console.log(`✗ [${reason}] נמחק: [${duplicate.data.brand ?? '-'}] ${duplicate.data.name}`);
  }

  return deleted;
}

let db;

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error('שימוש: node scripts/remove-duplicate-products.mjs <admin-email> <admin-password>');
    process.exit(1);
  }

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  db = getFirestore(app);

  console.log('מתחבר ל-Firebase...');
  await signInWithEmailAndPassword(auth, email, password);

  const snapshot = await getDocs(collection(db, 'products'));
  const totalBefore = snapshot.size;
  console.log(`סה"כ מוצרים לפני: ${totalBefore}`);

  const products = [];
  snapshot.forEach(docSnap => {
    products.push({ id: docSnap.id, data: docSnap.data() });
  });

  let deleted = 0;

  const exactGroups = new Map();
  for (const product of products) {
    const key = exactKey(product.data);
    if (!exactGroups.has(key)) exactGroups.set(key, []);
    exactGroups.get(key).push(product);
  }

  for (const items of exactGroups.values()) {
    deleted += await deleteDuplicates(items, 'שם זהה');
  }

  const remainingSnapshot = await getDocs(collection(db, 'products'));
  const remaining = [];
  remainingSnapshot.forEach(docSnap => {
    remaining.push({ id: docSnap.id, data: docSnap.data() });
  });

  const imageGroups = new Map();
  for (const product of remaining) {
    const imageUrl = (product.data.imageUrl ?? '').trim();
    if (!imageUrl) continue;
    if (!imageGroups.has(imageUrl)) imageGroups.set(imageUrl, []);
    imageGroups.get(imageUrl).push(product);
  }

  for (const items of imageGroups.values()) {
    deleted += await deleteDuplicates(items, 'תמונה זהה');
  }

  const afterImageSnapshot = await getDocs(collection(db, 'products'));
  const afterImage = [];
  afterImageSnapshot.forEach(docSnap => {
    afterImage.push({ id: docSnap.id, data: docSnap.data() });
  });

  const baseGroups = new Map();
  for (const product of afterImage) {
    const key = baseName(product.data.name);
    if (!key) continue;
    if (!baseGroups.has(key)) baseGroups.set(key, []);
    baseGroups.get(key).push(product);
  }

  for (const items of baseGroups.values()) {
    const hasBranded = items.some(item => !!item.data.brand);
    const hasUnbranded = items.some(item => !item.data.brand);
    if (hasBranded && hasUnbranded && items.length > 1) {
      const toDelete = items.filter(item => !item.data.brand);
      const toKeep = items.filter(item => !!item.data.brand);
      if (toKeep.length >= 1 && toDelete.length >= 1) {
        for (const duplicate of toDelete) {
          await deleteDoc(doc(db, 'products', duplicate.id));
          deleted += 1;
          console.log(`✗ [ייבוא ישן] נמחק: [${duplicate.data.brand ?? '-'}] ${duplicate.data.name}`);
        }
      }
    }
  }

  const totalAfter = totalBefore - deleted;
  console.log(`\nנמחקו: ${deleted} מוצרים`);
  console.log(`נשארו: ${totalAfter} מוצרים ייחודיים`);
  process.exit(0);
}

main().catch(error => {
  console.error('שגיאה:', error.message ?? error);
  process.exit(1);
});
