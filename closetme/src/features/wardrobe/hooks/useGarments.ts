import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { markStartupComplete } from "../../../lib/performance";
import type { Garment } from "../../../types";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  deleteGarmentWithCascade,
  listGarments,
} from "../services/garmentService";
import {
  EMPTY_FILTERS,
  filterGarments,
  type GarmentFilters,
} from "../utils/garmentFilters";

export function useGarments() {
  const { user } = useAuth();
  const [garments, setGarments] = useState<Garment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<GarmentFilters>(EMPTY_FILTERS);

  const fetchGarments = useCallback(async () => {
    if (!user) {
      setGarments([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(false);
      setGarments(await listGarments(user.uid));
    } catch (err) {
      console.warn("[ClosetMe] Erro ao carregar peças:", err);
      setError(true);
    } finally {
      setLoading(false);
      markStartupComplete("guarda-roupa carregado");
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchGarments();
    }, [fetchGarments]),
  );

  const filteredGarments = useMemo(
    () => filterGarments(garments, search, filters),
    [garments, search, filters],
  );

  async function deleteGarment(garmentId: string) {
    if (!user) return;
    await deleteGarmentWithCascade(user.uid, garmentId);
    setGarments((prev) => prev.filter((item) => item.id !== garmentId));
  }

  return {
    /** Todas as peças do usuário. */
    garments,
    /** Peças que passam pela busca e pelos filtros. */
    filteredGarments,
    loading,
    error,
    search,
    setSearch,
    filters,
    setFilters,
    clearFilters: () => {
      setSearch("");
      setFilters(EMPTY_FILTERS);
    },
    refreshGarments: fetchGarments,
    deleteGarment,
  };
}
