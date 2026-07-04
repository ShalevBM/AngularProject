import { Injectable } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  updateDoc,
  deleteDoc
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { AppUser, UserRole } from '../models/app-user.interface';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private collectionName = 'users';

  constructor(private firestore: Firestore) {}

  getAll(): Observable<AppUser[]> {
    const usersRef = collection(this.firestore, this.collectionName);
    return collectionData(usersRef, { idField: 'uid' }) as Observable<AppUser[]>;
  }

  getById(uid: string): Observable<AppUser> {
    const userRef = doc(this.firestore, `${this.collectionName}/${uid}`);
    return docData(userRef, { idField: 'uid' }) as Observable<AppUser>;
  }

  updateRole(uid: string, role: UserRole) {
    const userRef = doc(this.firestore, `${this.collectionName}/${uid}`);
    return updateDoc(userRef, { role });
  }

  updateProfile(uid: string, data: Partial<AppUser>) {
    const userRef = doc(this.firestore, `${this.collectionName}/${uid}`);
    return updateDoc(userRef, { ...data });
  }

  delete(uid: string) {
    const userRef = doc(this.firestore, `${this.collectionName}/${uid}`);
    return deleteDoc(userRef);
  }
}
