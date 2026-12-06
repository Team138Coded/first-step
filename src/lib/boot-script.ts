/*
 * One tiny script that runs before first paint, so a pinned theme or a larger text
 * size never flashes in late. A plain module (not "use client") so the server layout
 * can inline it.
 */

export const THEME_KEY = "first-step-theme";
export const SETTINGS_KEY = "first-step-settings";

export const bootScript = [
  `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`,
  `try{var s=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")||"{}"),r=document.documentElement.dataset;if(["large","larger"].indexOf(s.textSize)>-1)r.textSize=s.textSize;if(s.contrast==="more")r.contrast="more";if(s.motion==="less")r.motion="less";if(s.spacing==="wide")r.spacing="wide";if(s.focusMode===true)r.focusMode="true"}catch(e){}`,
].join("");
