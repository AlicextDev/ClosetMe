import { colors } from "@/theme";
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from "react-native-svg";

/** Cenas do tutorial de fotos: cada dica tem uma certa e uma errada. */
export type PhotoGuideScene =
  | "light-good"
  | "light-bad"
  | "shadow-good"
  | "shadow-bad"
  | "surface-good"
  | "surface-bad"
  | "frame-good"
  | "frame-bad";

const INK = colors.borderRetro;
const SHIRT =
  "M44 34 L30 42 L20 58 L32 66 L38 59 L38 92 L82 92 L82 59 L88 66 L100 58 L90 42 L76 34 C72 43 48 43 44 34 Z";

function Shirt() {
  return (
    <Path
      d={SHIRT}
      fill={colors.accent.default}
      stroke={INK}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  );
}

/** Sombra só por cima da camiseta, como aparece depois de tirar o fundo. */
function ShirtShadow({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Defs>
        <ClipPath id={id}>
          <Path d={SHIRT} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`} opacity={0.5}>
        {children}
      </G>
    </>
  );
}

function Phone({ x, y }: { x: number; y: number }) {
  return (
    <G>
      <Rect
        x={x}
        y={y}
        width={16}
        height={27}
        rx={3}
        fill={colors.surface}
        stroke={INK}
        strokeWidth={2.5}
      />
      <Ellipse cx={x + 5} cy={y + 6} rx={2} ry={2} fill={INK} />
    </G>
  );
}

function Scene({ scene }: { scene: PhotoGuideScene }) {
  switch (scene) {
    case "light-good":
      return (
        <>
          <Polygon
            points="20,10 20,42 104,96 104,40"
            fill={colors.primary.default}
            opacity={0.45}
          />
          <Rect
            x={5}
            y={8}
            width={20}
            height={34}
            rx={2}
            fill={colors.primary.default}
            stroke={INK}
            strokeWidth={2.5}
          />
          <Line x1={15} y1={8} x2={15} y2={42} stroke={INK} strokeWidth={2} />
          <Line x1={5} y1={25} x2={25} y2={25} stroke={INK} strokeWidth={2} />
          <G x={8} y={4}>
            <Shirt />
          </G>
        </>
      );
    case "light-bad":
      return (
        <>
          <Rect
            width={120}
            height={104}
            fill={colors.text.secondary}
            opacity={0.55}
          />
          <G opacity={0.75}>
            <Shirt />
          </G>
          <Polygon
            points="62,4 50,22 59,22 55,36 70,16 61,16 66,4"
            fill={colors.primary.default}
            stroke={INK}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </>
      );
    case "shadow-good":
      return (
        <>
          <G x={-12}>
            <Shirt />
          </G>
          <Phone x={97} y={6} />
        </>
      );
    case "shadow-bad":
      return (
        <>
          <Shirt />
          <ShirtShadow id="phone-shadow">
            <Rect x={56} y={52} width={24} height={34} rx={3} fill={INK} />
            <Polygon points="66,80 84,74 100,104 70,104" fill={INK} />
          </ShirtShadow>
          <Phone x={52} y={3} />
        </>
      );
    case "surface-good":
      return (
        <>
          <Rect
            x={6}
            y={18}
            width={108}
            height={82}
            rx={6}
            fill={colors.surface}
          />
          <Shirt />
        </>
      );
    case "surface-bad":
      return (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Rect
              key={i}
              x={i * 16}
              width={8}
              height={104}
              fill={colors.accent.default}
              opacity={0.75}
            />
          ))}
          <Path
            d="M42 38 L30 50 L36 62 L30 74 L42 90 L58 84 L72 94 L88 82 L82 68 L92 56 L78 40 L62 46 Z"
            fill={colors.accent.default}
            stroke={INK}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <Path
            d="M44 52 L56 60 L50 74 M66 52 L62 66 L76 72 M58 80 L64 74"
            fill="none"
            stroke={INK}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </>
      );
    case "frame-good":
      return (
        <>
          <Shirt />
          <FrameCorners />
        </>
      );
    case "frame-bad":
      return (
        <>
          <G transform="translate(-14 6) scale(1.7)">
            <Shirt />
          </G>
          <FrameCorners />
        </>
      );
  }
}

/** Cantos do visor da câmera. */
function FrameCorners() {
  return (
    <Path
      d="M10 22 V10 H22 M98 10 H110 V22 M110 86 V98 H98 M22 98 H10 V86"
      fill="none"
      stroke={INK}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** Ilustração de uma cena; a descrição para leitor de tela fica em quem a usa. */
export function PhotoGuideArt({ scene }: { scene: PhotoGuideScene }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 120 104">
      <Scene scene={scene} />
    </Svg>
  );
}
