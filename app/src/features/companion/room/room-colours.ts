// The colours of all that the reading of the reader draws into the room: spines, dots, hands, the lighthouse. They are those of the
// pictures in `pictures/`, which bring their own. The room follows the sun of the phone (`room-light.ts`) and not the look, so
// none of them is a value of the look; whatever has words stands on a panel of the look.

/** The backs and covers of books. */
export const BOOK_COLOURS = [
  "#E8503A",
  "#2A6FC4",
  "#FFC93D",
  "#C2559A",
  "#3F8F62",
  "#FF8E6E",
  "#36A89F",
] as const;

/** The colours of what the reading draws into the room. */
export const ROOM_COLOURS = {
  /** What is written or drawn with a pen. */
  ink: "#3A1428",
  /** The dots of the days, the arrow of the ruler, the long hand, the hearts. */
  ember: "#F0592C",
  /** A day without a book. */
  pale: "#DCC6B3",
  paper: "#FFF3DE",
  light: "#FFFFFF",
  gold: "#FFD84F",
  goldLight: "#FFF6CF",
  /** The lower rim of a medal. */
  goldShade: "#D99A2B",
  /** The shadow under the light on a thing that can be tapped. */
  shade: "#3A142850",
  /** The shadow under a small cover. */
  shadow: "#B9834F",
  /** A porthole: the side of its ring, the way through the wall, and the edge around the glass. */
  rimSide: "#7A3D24",
  rimDeep: "#A65A32",
  rimEdge: "#5E2C18",
  /** The lighthouse: its white floors, their side in the shade, the red one's, the rock, the sea around it and the roof. */
  tower: "#FFF9EC",
  towerShade: "#E4CBB4",
  emberShade: "#B93A22",
  rock: "#8C6A5E",
  rockLight: "#B08D7C",
  sea: "#36A89F",
  foam: "#BFEDE6",
  /** The jar with finds: its glass, its cork and its shadow on the boards. */
  glass: "#D8F3EF",
  cork: "#B5733F",
  jarShade: "#7A4A2C",
} as const;
