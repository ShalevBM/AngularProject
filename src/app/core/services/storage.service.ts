import { Injectable } from '@angular/core';
import {
  Storage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from '@angular/fire/storage';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  constructor(private storage: Storage) {}

  async uploadImage(
    folderPath: string,
    file: File
  ): Promise<{ url: string; path: string }> {
    const fileName = `${Date.now()}_${this.sanitizeFileName(file.name)}`;
    const path = `${folderPath}/${fileName}`;
    const storageRef = ref(this.storage, path);

    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);

    return { url, path };
  }

  private sanitizeFileName(fileName: string): string {
    return fileName
      .normalize('NFKD')
      .replace(/[^\w.-]+/g, '_');
  }

  async updateImage(
    oldPath: string | null,
    folderPath: string,
    file: File
  ): Promise<{ url: string; path: string }> {
    if (oldPath) {
      await this.deleteImage(oldPath);
    }
    return this.uploadImage(folderPath, file);
  }

  async deleteImage(path: string): Promise<void> {
    const storageRef = ref(this.storage, path);
    await deleteObject(storageRef).catch(() => {
      // ignore if the file no longer exists
    });
  }
}
