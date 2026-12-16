import { db } from "@/lib/firebase";
import type { Garment, GarmentCategory, Outfit } from "@/types";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import {
  deleteGarmentPhoto,
  uploadGarmentPhoto,
  type ProcessedImage,
} from "./imageService";

export async function createGarment(
  userId: string,
  data: Omit<Garment, "id" | "createdAt" | "photoUrl" | "photoPath">,
  image: ProcessedImage | null,
): Promise<Garment> {
  const garmentsRef = collection(db, "users", userId, "garments");
  const newDocRef = doc(garmentsRef);

  const photo = image
    ? await uploadGarmentPhoto(userId, newDocRef.id, image)
    : null;

  const newGarment: Garment = {
    ...data,
    id: newDocRef.id,
    photoUrl: photo?.photoUrl ?? "",
    ...(photo ? { photoPath: photo.photoPath } : {}),
    createdAt: Date.now(),
  };

  try {
    await setDoc(newDocRef, newGarment);
  } catch (err) {
    // Não deixa foto órfã no Storage se o documento não foi gravado.
    if (photo) await deleteGarmentPhoto(photo.photoPath).catch(() => {});
    throw err;
  }
  return newGarment;
}

export async function listGarments(
  userId: string,
  categoryFilter?: GarmentCategory | "all",
): Promise<Garment[]> {
  const garmentsRef = collection(db, "users", userId, "garments");
  const q = query(garmentsRef, orderBy("createdAt", "desc"));

  const snapshot = await getDocs(q);
  const garments: Garment[] = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as Garment;
    if (
      !categoryFilter ||
      categoryFilter === "all" ||
      data.category === categoryFilter
    ) {
      garments.push(data);
    }
  });

  return garments;
}

export async function getGarmentById(
  userId: string,
  garmentId: string,
): Promise<Garment | null> {
  const docRef = doc(db, "users", userId, "garments", garmentId);
  const snap = await getDoc(docRef);

  if (snap.exists()) {
    return snap.data() as Garment;
  }

  return null;
}

export async function checkGarmentDeletionImpact(
  userId: string,
  garmentId: string,
): Promise<{
  affectedCount: number;
  updatedCount: number;
  deletedCount: number;
  affectedOutfits: {
    outfit: Outfit;
    remainingIds: string[];
    isStillComplete: boolean;
  }[];
}> {
  const allGarments = await listGarments(userId);
  const garmentsMap = new Map<string, Garment>(
    allGarments.map((g) => [g.id, g]),
  );

  const outfitsRef = collection(db, "users", userId, "outfits");
  const snap = await getDocs(outfitsRef);
  const allOutfits: Outfit[] = [];
  snap.forEach((d) => allOutfits.push(d.data() as Outfit));

  const affectedOutfits = allOutfits
    .filter((o) => o.garmentIds.includes(garmentId))
    .map((outfit) => {
      const remainingIds = outfit.garmentIds.filter((id) => id !== garmentId);
      const remainingGarments = remainingIds
        .map((id) => garmentsMap.get(id))
        .filter((g): g is Garment => Boolean(g));

      const hasTop = remainingGarments.some((g) => g.category === "top");
      const hasBottom = remainingGarments.some((g) => g.category === "bottom");
      const hasOnePiece = remainingGarments.some(
        (g) => g.category === "one_piece",
      );
      const hasShoes = remainingGarments.some((g) => g.category === "shoes");

      const isStillComplete =
        hasShoes && (hasOnePiece || (hasTop && hasBottom));

      return {
        outfit,
        remainingIds,
        isStillComplete,
      };
    });

  const updatedCount = affectedOutfits.filter(
    (item) => item.isStillComplete,
  ).length;
  const deletedCount = affectedOutfits.filter(
    (item) => !item.isStillComplete,
  ).length;

  return {
    affectedCount: affectedOutfits.length,
    updatedCount,
    deletedCount,
    affectedOutfits,
  };
}

export async function deleteGarmentWithCascade(
  userId: string,
  garmentId: string,
): Promise<void> {
  const [impact, garment] = await Promise.all([
    checkGarmentDeletionImpact(userId, garmentId),
    getGarmentById(userId, garmentId),
  ]);

  // Tudo numa única gravação atômica: ou a peça e os looks mudam juntos, ou nada muda (RNF10).
  const batch = writeBatch(db);
  for (const item of impact.affectedOutfits) {
    const outfitDocRef = doc(db, "users", userId, "outfits", item.outfit.id);
    if (!item.isStillComplete) {
      batch.delete(outfitDocRef);
    } else {
      batch.update(outfitDocRef, { garmentIds: item.remainingIds });
    }
  }
  batch.delete(doc(db, "users", userId, "garments", garmentId));
  await batch.commit();

  if (garment?.photoPath) {
    await deleteGarmentPhoto(garment.photoPath).catch((err) =>
      console.warn("[ClosetMe] Peça excluída, mas a foto não foi removida:", err),
    );
  }
}
