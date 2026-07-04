import { Injectable } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs
} from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import { Category } from '../models/category.interface';
import { sanitizeFirestoreData } from '../utils/firestore.util';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private collectionName = 'categories';

  constructor(private firestore: Firestore) {}

  getAll(): Observable<Category[]> {
    const categoriesRef = collection(this.firestore, this.collectionName);
    return collectionData(categoriesRef, { idField: 'id' }) as Observable<Category[]>;
  }

  getAllOnce(): Observable<Category[]> {
    const categoriesRef = collection(this.firestore, this.collectionName);
    return from(getDocs(categoriesRef)).pipe(
      map(snapshot =>
        snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Category))
      )
    );
  }

  getById(id: string): Observable<Category> {
    const categoryRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return docData(categoryRef, { idField: 'id' }) as Observable<Category>;
  }

  getByIdOnce(id: string): Observable<Category | null> {
    const categoryRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return from(getDoc(categoryRef)).pipe(
      map(snapshot =>
        snapshot.exists()
          ? ({ id: snapshot.id, ...snapshot.data() } as Category)
          : null
      )
    );
  }

  create(category: Partial<Category>) {
    const categoriesRef = collection(this.firestore, this.collectionName);
    return addDoc(categoriesRef, sanitizeFirestoreData(category));
  }

  update(id: string, category: Partial<Category>) {
    const categoryRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return updateDoc(categoryRef, sanitizeFirestoreData(category));
  }

  delete(id: string) {
    const categoryRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return deleteDoc(categoryRef);
  }
}
