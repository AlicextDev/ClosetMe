import { Photo } from "@/components/ui/Photo";
import { colors, radii, spacing, typography } from "@/theme";
import type { Garment, GarmentCategory } from "@/types";
import { Feather } from "@expo/vector-icons";
import type React from "react";
import { useReducer, useState } from "react";
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";

/** Posição e tamanho de uma peça sobre a foto (frações da largura/altura). */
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

interface CanvasState {
  width: number;
  height: number;
  placements: Record<string, Placement & { originX: number; originY: number }>;
  selectedId: string | null;
}

type Action =
  | { type: "layout"; width: number }
  | { type: "grab"; id: string; initial: Placement }
  | { type: "drag"; id: string; dx: number; dy: number }
  | { type: "resize"; id: string; initial: Placement; delta: number };

function clamp(p: Placement): Placement {
  const size = Math.min(1.2, Math.max(0.1, p.size));
  return {
    size,
    // Mantém a peça ao menos parcialmente dentro da foto.
    x: Math.min(0.95, Math.max(-size + 0.05, p.x)),
    y: Math.min(0.95, Math.max(-0.3, p.y)),
  };
}

function reducer(state: CanvasState, action: Action): CanvasState {
  switch (action.type) {
    case "layout":
      return { ...state, width: action.width, height: (action.width * 4) / 3 };
    case "grab": {
      const current = state.placements[action.id] ?? action.initial;
      return {
        ...state,
        selectedId: action.id,
        placements: {
          ...state.placements,
          [action.id]: { ...current, originX: current.x, originY: current.y },
        },
      };
    }
    case "drag": {
      const current = state.placements[action.id];
      if (!current || !state.width) return state;
      const moved = clamp({
        size: current.size,
        x: current.originX + action.dx / state.width,
        y: current.originY + action.dy / state.height,
      });
      return {
        ...state,
        placements: {
          ...state.placements,
          [action.id]: { ...current, ...moved },
        },
      };
    }
    case "resize": {
      const current = state.placements[action.id] ?? {
        ...action.initial,
        originX: action.initial.x,
        originY: action.initial.y,
      };
      const resized = clamp({ ...current, size: current.size + action.delta });
      return {
        ...state,
        placements: {
          ...state.placements,
          [action.id]: { ...current, ...resized },
        },
      };
    }
  }
}

function DraggableGarment({
  garment,
  placement,
  width: canvasWidth,
  height: canvasHeight,
  selected,
  dispatch,
}: {
  garment: Garment;
  placement: Placement;
  width: number;
  height: number;
  selected: boolean;
  dispatch: React.Dispatch<Action>;
}) {
  // Criado uma vez: os gestos só enviam ações; quem calcula é o reducer.
  const [responder] = useState(() => {
    const initial = DEFAULT_PLACEMENT[garment.category];
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () =>
        dispatch({ type: "grab", id: garment.id, initial }),
      onPanResponderMove: (_, g) =>
        dispatch({ type: "drag", id: garment.id, dx: g.dx, dy: g.dy }),
    });
  });

  const size = placement.size * canvasWidth;
  return (
    <View
      {...responder.panHandlers}
      style={[
        styles.garment,
        {
          left: placement.x * canvasWidth,
          top: placement.y * canvasHeight,
          width: size,
          height: size,
          zIndex: LAYER[garment.category],
        },
        selected && styles.garmentSelected,
      ]}
    >
      <Photo
        source={{ uri: garment.photoUrl }}
        style={styles.garmentImage}
        contentFit="contain"
      />
    </View>
  );
}

/**
 * Provador sem IA: as fotos das peças (já sem fundo) ficam sobre a foto do
 * usuário. Arraste para posicionar e use os botões para ajustar o tamanho.
 * A foto pessoal não sai do aparelho.
 */
export function OverlayCanvas({
  personUri,
  garments,
}: {
  personUri: string;
  garments: Garment[];
}) {
  const [state, dispatch] = useReducer(reducer, {
    width: 0,
    height: 0,
    placements: {},
    selectedId: null,
  });

  const placementOf = (g: Garment): Placement =>
    state.placements[g.id] ?? DEFAULT_PLACEMENT[g.category];

  const selected = garments.find((g) => g.id === state.selectedId);

  return (
    <View>
      <View
        style={[styles.canvas, { height: state.height || undefined }]}
        onLayout={(e: LayoutChangeEvent) =>
          dispatch({ type: "layout", width: e.nativeEvent.layout.width })
        }
      >
        <Photo source={{ uri: personUri }} style={styles.person} />
        {state.width > 0 &&
          garments
            .filter((g) => g.photoUrl)
            .map((g) => (
              <DraggableGarment
                key={g.id}
                garment={g}
                placement={placementOf(g)}
                width={state.width}
                height={state.height}
                selected={g.id === state.selectedId}
                dispatch={dispatch}
              />
            ))}
      </View>

      {selected ? (
        <View style={styles.toolbar}>
          <Text style={styles.toolbarLabel} numberOfLines={1}>
            {selected.name}
          </Text>
          {[
            { delta: -0.05, icon: "minus" as const, label: "Diminuir peça" },
            { delta: 0.05, icon: "plus" as const, label: "Aumentar peça" },
          ].map((b) => (
            <Pressable
              key={b.icon}
              onPress={() =>
                dispatch({
                  type: "resize",
                  id: selected.id,
                  initial: DEFAULT_PLACEMENT[selected.category],
                  delta: b.delta,
                })
              }
              style={styles.toolButton}
              accessibilityLabel={b.label}
            >
              <Feather name={b.icon} size={18} color={colors.text.primary} />
            </Pressable>
          ))}
        </View>
      ) : (
        <Text style={styles.hint}>
          Arraste as peças para posicionar. Toque numa peça para mudar o
          tamanho.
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
  garmentImage: { width: "100%", height: "100%" },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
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
