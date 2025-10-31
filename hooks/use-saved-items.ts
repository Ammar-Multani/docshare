import AsyncStorage from "@react-native-async-storage/async-storage";
import { useState, useEffect, useCallback } from "react";

export interface SavedGalleryItem {
  id: string;
  uri: string;
  fileName: string;
  savedAt: number;
  fileSize?: number;
}

export interface SavedDocumentItem {
  id: string;
  uri: string;
  fileName: string;
  savedAt: number;
  mimeType?: string;
  fileSize?: number;
  type: "image" | "text" | "url" | "file";
  content?: string; // For text/url items
}

const GALLERY_STORAGE_KEY = "@docshare:saved_gallery";
const DOCUMENTS_STORAGE_KEY = "@docshare:saved_documents";

export function useSavedGallery() {
  const [items, setItems] = useState<SavedGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      const data = await AsyncStorage.getItem(GALLERY_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        setItems(Array.isArray(parsed) ? parsed : []);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error("[useSavedGallery] Error loading items:", error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const addItem = useCallback(
    async (item: Omit<SavedGalleryItem, "id" | "savedAt">) => {
      try {
        const newItem: SavedGalleryItem = {
          ...item,
          id: `gallery_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          savedAt: Date.now(),
        };
        const updated = [newItem, ...items];
        await AsyncStorage.setItem(
          GALLERY_STORAGE_KEY,
          JSON.stringify(updated)
        );
        setItems(updated);
        return newItem;
      } catch (error) {
        console.error("[useSavedGallery] Error adding item:", error);
        throw error;
      }
    },
    [items]
  );

  const removeItem = useCallback(
    async (id: string) => {
      try {
        const updated = items.filter((item) => item.id !== id);
        await AsyncStorage.setItem(
          GALLERY_STORAGE_KEY,
          JSON.stringify(updated)
        );
        setItems(updated);
      } catch (error) {
        console.error("[useSavedGallery] Error removing item:", error);
        throw error;
      }
    },
    [items]
  );

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  return { items, loading, addItem, removeItem, refresh: loadItems };
}

export function useSavedDocuments() {
  const [items, setItems] = useState<SavedDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      const data = await AsyncStorage.getItem(DOCUMENTS_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        setItems(Array.isArray(parsed) ? parsed : []);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error("[useSavedDocuments] Error loading items:", error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const addItem = useCallback(
    async (item: Omit<SavedDocumentItem, "id" | "savedAt">) => {
      try {
        const newItem: SavedDocumentItem = {
          ...item,
          id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          savedAt: Date.now(),
        };
        const updated = [newItem, ...items];
        await AsyncStorage.setItem(
          DOCUMENTS_STORAGE_KEY,
          JSON.stringify(updated)
        );
        setItems(updated);
        return newItem;
      } catch (error) {
        console.error("[useSavedDocuments] Error adding item:", error);
        throw error;
      }
    },
    [items]
  );

  const removeItem = useCallback(
    async (id: string) => {
      try {
        const updated = items.filter((item) => item.id !== id);
        await AsyncStorage.setItem(
          DOCUMENTS_STORAGE_KEY,
          JSON.stringify(updated)
        );
        setItems(updated);
      } catch (error) {
        console.error("[useSavedDocuments] Error removing item:", error);
        throw error;
      }
    },
    [items]
  );

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  return { items, loading, addItem, removeItem, refresh: loadItems };
}

