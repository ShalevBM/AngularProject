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
import { Observable } from 'rxjs';
import { Order, OrderStatus } from '../models/order.interface';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private collectionName = 'orders';

  constructor(private firestore: Firestore) {}

  getAll(): Observable<Order[]> {
    const ordersRef = collection(this.firestore, this.collectionName);
    const ordersQuery = query(ordersRef, orderBy('createdAt', 'desc'));
    return collectionData(ordersQuery, { idField: 'id' }) as Observable<Order[]>;
  }

  getByUser(userId: string): Observable<Order[]> {
    const ordersRef = collection(this.firestore, this.collectionName);
    const userOrdersQuery = query(
      ordersRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    return collectionData(userOrdersQuery, { idField: 'id' }) as Observable<Order[]>;
  }

  getById(id: string): Observable<Order> {
    const orderRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return docData(orderRef, { idField: 'id' }) as Observable<Order>;
  }

  create(order: Partial<Order>) {
    const ordersRef = collection(this.firestore, this.collectionName);
    return addDoc(ordersRef, {
      ...order,
      status: 'pending' as OrderStatus,
      createdAt: serverTimestamp()
    });
  }

  updateStatus(id: string, status: OrderStatus) {
    const orderRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return updateDoc(orderRef, { status });
  }

  delete(id: string) {
    const orderRef = doc(this.firestore, `${this.collectionName}/${id}`);
    return deleteDoc(orderRef);
  }
}
