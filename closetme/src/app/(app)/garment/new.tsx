import { useAuth } from "@/features/auth/hooks/useAuth";
import { GarmentForm } from "@/features/wardrobe/components/GarmentForm";
import { createGarment } from "@/features/wardrobe/services/garmentService";
import { router } from "expo-router";

export default function NewGarmentScreen() {
  const { user } = useAuth();

  return (
    <GarmentForm
      title="Nova peça"
      submitLabel="Salvar peça"
      onSubmit={async (data, photo) => {
        if (!user) throw new Error("Sessão expirada. Entre novamente.");
        await createGarment(user.uid, data, photo ?? null);
        router.back();
      }}
    />
  );
}
