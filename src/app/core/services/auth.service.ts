import { Injectable } from '@angular/core';
import {
  Auth,
  authState,
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from '@angular/fire/auth';
import {
  Firestore,
  doc,
  docData,
  setDoc,
  serverTimestamp
} from '@angular/fire/firestore';
import { from, Observable, of, shareReplay, switchMap, take } from 'rxjs';
import { AppUser } from '../models/app-user.interface';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  readonly currentUser$: Observable<AppUser | null>;
  readonly authResolved$: Observable<AppUser | null>;

  constructor(
    private auth: Auth,
    private firestore: Firestore
  ) {
    this.currentUser$ = authState(this.auth).pipe(
      switchMap(firebaseUser => {
        if (!firebaseUser) {
          return of(null);
        }
        const userRef = doc(this.firestore, `users/${firebaseUser.uid}`);
        return docData(userRef) as Observable<AppUser | null>;
      }),
      shareReplay({ bufferSize: 1, refCount: true })
    );

    this.authResolved$ = authState(this.auth).pipe(
      take(1),
      switchMap(firebaseUser => {
        if (!firebaseUser) {
          return of(null);
        }
        const userRef = doc(this.firestore, `users/${firebaseUser.uid}`);
        return (docData(userRef) as Observable<AppUser | null>).pipe(take(1));
      }),
      shareReplay({ bufferSize: 1, refCount: true })
    );
  }

  login(email: string, password: string): Observable<void> {
    return from(
      signInWithEmailAndPassword(this.auth, email, password).then(() => undefined)
    );
  }

  register(email: string, password: string, displayName: string): Observable<void> {
    return from(
      createUserWithEmailAndPassword(this.auth, email, password).then(async credential => {
        await updateProfile(credential.user, { displayName });

        const userRef = doc(this.firestore, `users/${credential.user.uid}`);
        const newUser: Omit<AppUser, 'createdAt'> & { createdAt: unknown } = {
          uid: credential.user.uid,
          email,
          displayName,
          role: 'user',
          createdAt: serverTimestamp()
        };

        try {
          await setDoc(userRef, newUser);
        } catch (error) {
          await deleteUser(credential.user);
          throw error;
        }
      })
    );
  }

  resetPassword(email: string): Observable<void> {
    return from(sendPasswordResetEmail(this.auth, email).then(() => undefined));
  }

  logout(): Observable<void> {
    return from(signOut(this.auth));
  }
}
