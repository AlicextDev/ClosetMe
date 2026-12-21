import { Photo } from "@/components/ui/Photo";
import { haptics } from "@/lib/haptics";
import { colors, motion, radii, spacing, typography } from "@/theme";
import type { Garment, GarmentCategory } from "@/types";
import { Feather } from "@expo/vector-icons";
import type React from "react";
import {
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/** Posição e tamanho iniciais de uma peça (frações da largura/altura). */
interface Placement {
  x: number;
  y: number;
  /** Largura da peça em fração da largura da foto. */
  size: number;
}

/** Posição inicial de cada tipo de peça sobre o corpo. */
const DEFAULT_PLACEMENT: Record<GarmentCategory, Placement> = {
  accessory: { x: 0.35, y: 0.05, size: 0.3 },
  top: { x: 0.22, y: 0.2, size: 0.56 },
  one_piece: { x: 0.2, y: 0.2, size: 0.6 },
  bottom: { x: 0.25, y: 0.48, size: 0.5 },
  shoes: { x: 0.3, y: 0.82, size: 0.4 },
};

/** Ordem de empilhamento: calçados e partes de baixo ficam por trás. */
const LAYER: Record<GarmentCategory, number> = {
  shoes: 1,
  bottom: 2,
  one_piece: 3,
  top: 4,
  accessory: 5,
};

const MIN_SCALE = 0.3;
const MAX_SCALE = 2.5;
const ROTATE_STEP = Math.PI / 12; // 15°

/** Comandos que a barra de ferramentas envia para a peça selecionada. */
interface GarmentHandle {
  resize: (factor: number) => void;
  rotate: (radians: number) => void;
  reset: () => void;
}

function clampValue(value: number, min: number, max: number) {
  "worklet";
  return Math.min(max, Math.max(min, value));
}

function DraggableGarment({
  garment,
  canvasWidth,
  canvasHeight,
  selected,
  onSelect,
  ref,
}: {
  garment: Garment;
  canvasWidth: number;
  canvasHeight: number;
  selected: boolean;
  onSelect: (id: string) => void;
  ref: React.Ref<GarmentHandle>;
}) {
  const placement = DEFAULT_PLACEMENT[garment.category];
  const size = placement.size * canvasWidth;
  const left = placement.x * canvasWidth;
  const top = placement.y * canvasHeight;

  // Deslocamento, escala e giro vivem na thread de UI: o gesto não passa
  // pelo React a cada quadro.
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);
  const lift = useSharedValue(1);
  const start = useSharedValue({ tx: 0, ty: 0, scale: 1, rotation: 0 });

  useImperativeHandle(
    ref,
    () => ({
      resize: (factor) => {
        scale.set(
          withSpring(
            clampValue(scale.get() * factor, MIN_SCALE, MAX_SCALE),
            motion.spring.gentle,
          ),
        );
      },
      rotate: (radians) => {
        rotation.set(
          withSpring(rotation.get() + radians, motion.spring.gentle),
        );
      },
      reset: () => {
        tx.set(withSpring(0, motion.spring.gentle));
        ty.set(withSpring(0, motion.spring.gentle));
        scale.set(withSpring(1, motion.spring.gentle));
        rotation.set(withSpring(0, motion.spring.gentle));
      },
    }),
    [tx, ty, scale, rotation],
  );

  const gesture = useMemo(() => {
    const id = garment.id;
    // Cada gesto guarda só o próprio ponto de partida, para que pinça e
    // arraste simultâneos não se atrapalhem.
    const grab = (part?: "move" | "scale" | "rotation") => {
      "worklet";
      const from = start.get();
      if (part === "move") {
        start.set({ ...from, tx: tx.get(), ty: ty.get() });
      } else if (part === "scale") {
        start.set({ ...from, scale: scale.get() });
      } else if (part === "rotation") {
        start.set({ ...from, rotation: rotation.get() });
      }
      lift.set(
        withSequence(
          withSpring(1.06, motion.spring.bouncy),
          withSpring(1, motion.spring.press),
        ),
      );
      scheduleOnRN(onSelect, id);
    };

    const pan = Gesture.Pan()
      .onStart(() => grab("move"))
      .onUpdate((e) => {
        // A peça pode sair parcialmente da foto, mas não sumir dela.
        tx.set(
          clampValue(
            start.get().tx + e.translationX,
            -left - size * 0.8,
            canvasWidth - left - size * 0.2,
          ),
        );
        ty.set(
          clampValue(
            start.get().ty + e.translationY,
            -top - size * 0.8,
            canvasHeight - top - size * 0.2,
          ),
        );
      });

    const pinch = Gesture.Pinch()
      .onStart(() => grab("scale"))
      .onUpdate((e) => {
        scale.set(
          clampValue(start.get().scale * e.scale, MIN_SCALE, MAX_SCALE),
        );
      });

    const rotate = Gesture.Rotation()
      .onStart(() => grab("rotation"))
      .onUpdate((e) => {
        rotation.set(start.get().rotation + e.rotation);
      });

    const tap = Gesture.Tap().onEnd(() => grab());

    return Gesture.Simultaneous(pan, pinch, rotate, tap);
  }, [
    garment.id,
    onSelect,
    left,
    top,
    size,
    canvasWidth,
    canvasHeight,
    tx,
    ty,
    scale,
    rotation,
    lift,
    start,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() },
      { scale: scale.get() * lift.get() },
      { rotate: `${rotation.get()}rad` },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          styles.garment,
          {
            left,
            top,
            width: size,
            height: size,
            // A peça selecionada fica por cima das outras.
            zIndex: selected ? 10 : LAYER[garment.category],
          },
          selected && styles.garmentSelected,
          animatedStyle,
        ]}
      >
        <Photo
          source={{ uri: garment.photoUrl }}
          style={styles.garmentImage}
          contentFit="contain"
        />
      </Animated.View>
    </GestureDetector>
  );
}

const TOOLS = [
  { key: "smaller", icon: "minus", label: "Diminuir peça" },
  { key: "bigger", icon: "plus", label: "Aumentar peça" },
  { key: "left", icon: "rotate-ccw", label: "Girar para a esquerda" },
  { key: "right", icon: "rotate-cw", label: "Girar para a direita" },
  { key: "reset", icon: "maximize", label: "Voltar ao lugar" },
] as const;

/**
 * Provador: as fotos das peças (já sem fundo) ficam sobre a foto do
 * usuário. Arraste para posicionar, faça pinça para mudar o tamanho e gire
 * com dois dedos; os botões fazem o mesmo para quem não usa gestos.
 * A foto pessoal não sai do aparelho.
 */
export function OverlayCanvas({
  personUri,
  garments,
}: {
  personUri: string;
  garments: Garment[];
}) {
  const [width, setWidth] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const handles = useRef<Record<string, GarmentHandle | null>>({});
  const height = (width * 4) / 3;

  const handleSelect = useCallback((id: string) => {
    setSelectedId((current) => {
      if (current !== id) haptics.select();
      return id;
    });
  }, []);

  const selected = garments.find((g) => g.id === selectedId);

  function runTool(key: (typeof TOOLS)[number]["key"]) {
    if (!selected) return;
    const handle = handles.current[selected.id];
    if (!handle) return;
    haptics.tap();
    if (key === "smaller") handle.resize(0.9);
    else if (key === "bigger") handle.resize(1.1);
    else if (key === "left") handle.rotate(-ROTATE_STEP);
    else if (key === "right") handle.rotate(ROTATE_STEP);
    else handle.reset();
  }

  return (
    <View>
      <View
        style={[styles.canvas, { height: height || undefined }]}
        onLayout={(e: LayoutChangeEvent) =>
          setWidth(e.nativeEvent.layout.width)
        }
      >
        <Photo source={{ uri: personUri }} style={styles.person} />
        {width > 0 &&
          garments
            .filter((g) => g.photoUrl)
            .map((g) => (
              <DraggableGarment
                key={g.id}
                ref={(handle) => {
                  handles.current[g.id] = handle;
                }}
                garment={g}
                canvasWidth={width}
                canvasHeight={height}
                selected={g.id === selectedId}
                onSelect={handleSelect}
              />
            ))}
      </View>

      {selected ? (
        <View style={styles.toolbar}>
          <Text style={styles.toolbarLabel} numberOfLines={1}>
            {selected.name}
          </Text>
          {TOOLS.map((tool) => (
            <Pressable
              key={tool.key}
              onPress={() => runTool(tool.key)}
              style={styles.toolButton}
              accessibilityLabel={tool.label}
            >
              <Feather name={tool.icon} size={18} color={colors.text.primary} />
            </Pressable>
          ))}
        </View>
      ) : (
        <Text style={styles.hint}>
          Arraste as peças para posicionar. Faça pinça para mudar o tamanho e
          gire com dois dedos.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surfaceAlt,
    overflow: "hidden",
  },
  person: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  garment: { position: "absolute" },
  garmentSelected: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.accent.default,
    borderRadius: radii.md,
  },
  // Sem o fundo lilás padrão do Photo: a peça sem fundo fica só a peça.
  garmentImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "transparent",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  toolbarLabel: {
    flex: 1,
    ...typography.scale.small,
    color: colors.text.primary,
  },
  toolButton: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  hint: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: spacing.md,
    textAlign: "center",
  },
});
