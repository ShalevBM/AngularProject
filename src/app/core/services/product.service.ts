import { Injectable } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp
} from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import { Product } from '../models/product.interface';
import { sanitizeFirestoreData } from '../utils/firestore.util';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private collectionName = 'products';

  constructor(private firestore: Firestore) {}

  getAll(): Observable<Product[]> {
    const productsRef = collection(this.firestore, this.collectionName);
    return collectionData(productsRef, { idField: 'id' }) as Observable<Product[]>;
  }

  getAllOnce(): Observable<Product[]> {
    const productsRef = collection(this.firestore, this.collectionName);
    return from(getDocs(productsRef)).pipe(
      map(snapshot =>
        snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Product))
      )
    );
  }

  getByCategory(categoryId: string): Observable<Product[]> {
    const productsRef = collection(this.firestore, this.collectionName);
    const categoryQuery = query(productsRef, where('categoryId', '==', categoryId));
    return collectionData(categoryQuery, { idField: 'id' }) as Observable<Product[]>;
  }

  getByCategoryOnce(categoryId: string): Observable<Product[]> {
    const productsRef = collection(this.firestore, this.collectionName);
    const categoryQuery = query(productsRef, where('categoryId', '==', categoryId));
    return from(getDocs(categoryQuery)).pipe(
      map(snapshot =>
        snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Product))
      )
    );
  }

  countByCategory(categoryId: string): Observable<number> {
    return this.getByCategoryOnce(categoryId).pipe(map(products => products.length));
  }

  getById(id: string): Observable<Product> {
    const productRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return docData(productRef, { idField: 'id' }) as Observable<Product>;
  }

  getByIds(ids: string[]): Observable<Product[]> {
    if (ids.length === 0) {
      return from(Promise.resolve([]));
    }
    return this.getAllOnce().pipe(
      map(products => products.filter(product => ids.includes(product.id)))
    );
  }

  create(product: Partial<Product>) {
    const productsRef = collection(this.firestore, this.collectionName);
    return addDoc(productsRef, sanitizeFirestoreData({
      ...product,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }));
  }

  update(id: string, product: Partial<Product>) {
    const productRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return updateDoc(productRef, sanitizeFirestoreData({
      ...product,
      updatedAt: serverTimestamp()
    }));
  }

  delete(id: string) {
    const productRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return deleteDoc(productRef);
  }
}
