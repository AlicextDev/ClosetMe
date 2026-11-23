import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import type { Garment, GarmentCategory } from "../../../types";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  deleteGarmentWithCascade,
  listGarments,
} from "../services/garmentService";

export function useGarments() {
  const { user } = useAuth();
  const [garments, setGarments] = useState<Garment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<
    GarmentCategory | "all"
  >("all");

  const fetchGarments = useCallback(async () => {
    if (!user) {
      setGarments([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await listGarments(user.uid, selectedCategory);
      setGarments(data);
    } catch {
      setGarments([]);
    } finally {
      setLoading(false);
    }
  }, [user, selectedCategory]);

  useFocusEffect(
    useCallback(() => {
      fetchGarments();
    }, [fetchGarments]),
  );

  async function deleteGarment(garmentId: string) {
    if (!user) return;
    await deleteGarmentWithCascade(user.uid, garmentId);
    setGarments((prev) => prev.filter((item) => item.id !== garmentId));
  }

  return {
    garments,
    loading,
    selectedCategory,
    setSelectedCategory,
    refreshGarments: fetchGarments,
    deleteGarment,
  };
}
