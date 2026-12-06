/*
 * The story's scenes. Every picture is decoration (aria-hidden); what a scene shows is
 * told in words by `description`, in the content layer. These are PLACEHOLDER stills
 * until the art bible and keyframes are approved: the descriptions say so.
 */

export type SceneId = "door" | "hallway";

export type Scene = {
  poster: string;
  /** Painted first and kept if the poster fails, so the page still looks finished. */
  tone: string;
  description: string;
  placeholder: boolean;
};

export const SCENES: Record<SceneId, Scene> = {
  door: {
    poster: "/scenes/placeholder/door.svg",
    tone: "linear-gradient(180deg, #2a3442 0%, #6b6f7c 55%, #c9a98a 100%)",
    description: "A placeholder picture for now. The finished scene: a quiet street at dawn, and a closed front door.",
    placeholder: true,
  },
  hallway: {
    poster: "/scenes/placeholder/hallway.svg",
    tone: "linear-gradient(180deg, #1d1a17 0%, #3b3128 60%, #6e5a44 100%)",
    description: "A placeholder picture for now. The finished scene: a dim hallway with one lamp on.",
    placeholder: true,
  },
};
