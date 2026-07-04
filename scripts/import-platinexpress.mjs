/**
 * Fetches products from Platin Express (Shopify) and imports to MenWear Firestore.
 * Usage: node scripts/import-platinexpress.mjs <admin-email> <admin-password> [limit]
 */
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCV2hwjehplhjqC0PNNSmvkiGLbrbhtpe8',
  authDomain: 'angularproject-c37c1.firebaseapp.com',
  projectId: 'angularproject-c37c1',
  storageBucket: 'angularproject-c37c1.firebasestorage.app',
  messagingSenderId: '694341133970',
  appId: '1:694341133970:web:0e5ca42e4fc35c7fd8e84b'
};

const SOURCE_URL =
  'https://www.platinexpress.co.il/collections/men/products.json?limit=250';

const CATEGORY_MAP = {
  חולצות: 'חולצות',
  מכנסיים: 'מכנסיים',
  נעליים: 'נעליים',
  'מעילים וג\'קטים': 'מעילים',
  'סווטשירטים וקפוצ\'ונים': 'סווטשירטים',
  'חליפות ספורט': 'חליפות ספורט',
  אקססוריז: 'אקססוריז',
  'תיקים וארנקים': 'תיקים',
  'הלבשה תחתונה': 'הלבשה תחתונה'
};

const ALL_CATEGORIES = [
  'חולצות',
  'ג\'ינסים',
  'מכנסיים',
  'נעליים',
  'מעילים',
  'סווטשירטים',
  'חליפות ספורט',
  'אקססוריז',
  'תיקים',
  'הלבשה תחתונה'
];

const COLOR_MAP = {
  Black: 'שחור',
  White: 'לבן',
  Blue: 'כחול',
  Green: 'ירוק',
  Brown: 'חום',
  Red: 'אדום',
  Grey: 'אפור',
  Gray: 'אפור',
  Navy: 'כחול',
  Beige: 'חום'
};

function mapColor(values = []) {
  const english = values[0] ?? '';
  return COLOR_MAP[english] ?? (english || 'שחור');
}

function mapSizes(options = []) {
  const sizeOption = options.find(option => option.name === 'Size');
  return sizeOption?.values?.slice(0, 10) ?? ['M', 'L', 'XL'];
}

function resolveCategoryName(product) {
  const type = product.product_type;
  const tags = product.tags ?? [];
  const isJeans =
    tags.some(tag => tag.includes('ג\'ינס') || tag.includes('גינס')) ||
    product.title.includes('ג\'ינס');

  if (type === 'מכנסיים' && isJeans) {
    return 'ג\'ינסים';
  }

  return CATEGORY_MAP[type] ?? type ?? 'אחר';
}

function pickProducts(products, limit) {
  return products.slice(0, Math.min(limit, products.length));
}

function transformProduct(product, categoryIds) {
  const categoryName = resolveCategoryName(product);
  const categoryId = categoryIds[categoryName];
  const color = mapColor(product.options?.[0]?.values);
  const sizes = mapSizes(product.options);
  const price = Math.round(Number(product.variants?.[0]?.price ?? 0));

  return {
    name: product.title.trim(),
    brand: product.vendor?.trim() ?? '',
    description: product.body_html
      ? product.body_html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300)
      : `${product.vendor} | ${product.product_type}`,
    price,
    categoryId,
    sizes,
    colors: [color],
    stock: 10,
    imageUrl: product.images?.[0]?.src ?? '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

async function ensureCategories(db) {
  const existing = await getDocs(collection(db, 'categories'));
  const byName = {};
  existing.forEach(docSnap => {
    byName[docSnap.data().name] = docSnap.id;
  });

  const ids = { ...byName };

  for (const name of ALL_CATEGORIES) {
    if (!ids[name]) {
      const docRef = await addDoc(collection(db, 'categories'), {
        name,
        imageUrl: '',
        imagePath: ''
      });
      ids[name] = docRef.id;
      console.log(`נוצרה קטגוריה: ${name}`);
    }
  }

  return ids;
}

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];
  const limit = Number(process.argv[4] ?? 250);

  if (!email || !password) {
    console.error('שימוש: node scripts/import-platinexpress.mjs <admin-email> <admin-password> [limit]');
    process.exit(1);
  }

  console.log('מוריד מוצרים מפלטין אקספרס...');
  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`שגיאה בהורדה: ${response.status}`);
  }

  const data = await response.json();
  const selected = pickProducts(data.products ?? [], limit);
  console.log(`נבחרו ${selected.length} מוצרים לייבוא`);

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log('מתחבר ל-Firebase...');
  await signInWithEmailAndPassword(auth, email, password);

  const categoryIds = await ensureCategories(db);

  const existingProducts = await getDocs(collection(db, 'products'));
  const existingKeys = new Set();
  existingProducts.forEach(docSnap => {
    const data = docSnap.data();
    existingKeys.add(`${data.brand ?? ''}|${data.name ?? ''}`);
  });

  let imported = 0;
  let skipped = 0;
  for (const product of selected) {
    const payload = transformProduct(product, categoryIds);
    if (!payload.categoryId || !payload.imageUrl) {
      continue;
    }
    const key = `${payload.brand}|${payload.name}`;
    if (existingKeys.has(key)) {
      skipped += 1;
      continue;
    }
    await addDoc(collection(db, 'products'), payload);
    existingKeys.add(key);
    imported += 1;
    console.log(`✓ [${payload.brand}] ${payload.name} (${payload.price} ₪)`);
  }

  console.log(`\nסיום! יובאו ${imported} מוצרים, דולגו ${skipped} כפולים.`);
  process.exit(0);
}

main().catch(error => {
  console.error('שגיאה:', error.message ?? error);
  process.exit(1);
});
