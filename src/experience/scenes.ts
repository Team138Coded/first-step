/*
 * The story's scenes. Every picture is decoration (aria-hidden); what a scene shows is
 * told in words by `description`, in the content layer. The stills were generated
 * from docs/art-bible.md and approved by the owner.
 */

export type SceneId = "door" | "hallway" | "kitchen";

export type Scene = {
  /** Base path of the encoded stills: `${image}-960.webp`, `-1920.webp`, and `-64.webp` for the blurred backdrop. */
  image: string;
  /** Painted first and kept if the picture fails, so the page still looks finished. Art-bible colours. */
  tone: string;
  description: string;
  /**
   * Classes that frame the still when it is shown sharp (not as a backdrop), for a picture
   * whose subject would sit under the text card. The card sits low on every screen.
   */
  frame?: string;
  /** Base path of a muted looping clip for Cinematic: `${clip}.webm` (AV1) and `${clip}.mp4` (H.264). */
  clip?: string;
};

export const SCENES: Record<SceneId, Scene> = {
  door: {
    image: "/scenes/door",
    clip: "/clips/door-720",
    tone: "linear-gradient(180deg, #c9d3da 0%, #e8b98a 45%, #8a5a44 100%)",
    description: "A quiet street at dawn. A brick house with a sage-green front door, closed, and a small plant beside the step.",
    // The door sits low in the picture. Upright screens show the picture short and fade it
    // into its tone, so the door sits above the card; wide screens show it wider, anchored
    // left, so the door sits to the right of the card.
    frame:
      "portrait:h-[44%] portrait:[mask-image:linear-gradient(to_bottom,#000_75%,transparent)] landscape:w-[150%] landscape:max-w-none",
  },
  hallway: {
    image: "/scenes/hallway",
    clip: "/clips/hallway-720",
    tone: "linear-gradient(180deg, #3a3632 0%, #6e5a44 55%, #b08a5b 100%)",
    description: "Inside the house: a short hallway with oak floorboards and a long rug. A small lamp glows on a table by the wall, and stairs go up on the right.",
  },
  kitchen: {
    image: "/scenes/kitchen",
    tone: "linear-gradient(180deg, #efe8dc 0%, #c9b79c 55%, #b08a5b 100%)",
    description: "A small kitchen in morning light. An oak table with a mug and a folded tea towel. A kettle sits on the hob, and a clock hangs on the wall.",
  },
};

/** The room behind each subject's lessons. A subject without its room yet uses the hallway. */
export const ROOMS: Partial<Record<string, SceneId>> = { routines: "kitchen" };
