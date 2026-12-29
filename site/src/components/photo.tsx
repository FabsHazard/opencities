"use client";
import { useEffect, useRef, useState } from "react";
import { localeOf } from "@/lib/language";
import { postcard } from "@/lib/photo-card";
import { useText } from "./text";

const Icon = ({ path, size = 20 }: { path: string; size?: number }) => <svg className="shrink-0" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={path} /></svg>;
export const CAMERA = "M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z";

/** A stamp with its toothed edge and a small hill. */
const STAMP = "M4 4h2.500a1.500 1.500 0 0 0 3 0h5a1.500 1.500 0 0 0 3 0H20v4a1.500 1.500 0 0 0 0 3v2a1.500 1.500 0 0 0 0 3v4h-2.500a1.500 1.500 0 0 0-3 0h-5a1.500 1.500 0 0 0-3 0H4v-4a1.500 1.500 0 0 0 0-3v-2a1.500 1.500 0 0 0 0-3zM8 15.500l3-4 2 2.500 1.500-1.500 1.500 3z";

/** A phone saves a photo from its share sheet. Elsewhere it is downloaded. */
async function keep(picture: Blob, name: string) {
  const file = new File([picture], name, { type: picture.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (error) { if ((error as Error).name === "AbortError") return; }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file); link.download = file.name; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

/**
 * The buttons of photo mode, over the map and while roaming: a plain photo or a postcard, close and save. Everything stays on this device.
 * Choosing the postcard takes the photo and shows the card. To change the view, someone goes back to the photo.
 */
export function PhotoTools({ take, place, file, onClose }: { take: () => Promise<Blob | null>; place: string; /** The name of the saved file, without its ending. */ file: string; onClose: () => void }) {
  const { t, language } = useText(), [kind, setKind] = useState<"photo" | "postcard">("photo"), [state, setState] = useState<"idle" | "busy" | "failed">("idle"), [card, setCard] = useState<{ picture: Blob; url: string } | null>(null);
  const title = useRef<HTMLHeadingElement>(null), turn = useRef(0), greeting = t("walk.photo.greeting", { place });
  useEffect(() => () => { if (card) URL.revokeObjectURL(card.url); }, [card]);
  useEffect(() => () => { turn.current++; }, []);
  const choose = async (to: typeof kind) => {
    if (to === kind) return;
    const mine = ++turn.current;
    setKind(to); setCard(null); setState("idle");
    if (to === "photo") return;
    setState("busy");
    const day = new Intl.DateTimeFormat(localeOf(language), { month: "short", day: "numeric" }).format(), font = getComputedStyle(title.current!).fontFamily;
    const made = await take().then((photo) => photo && postcard(photo, { greeting, day, font })).catch(() => null);
    if (turn.current !== mine) return;
    if (made) { setCard({ picture: made, url: URL.createObjectURL(made) }); setState("idle"); } else { setKind("photo"); setState("failed"); }
  };
  const save = async () => {
    if (kind === "postcard") return card ? keep(card.picture, `${file}-postcard.jpg`) : undefined;
    setState("busy");
    const picture = await take().catch(() => null);
    if (picture) await keep(picture, `${file}.jpg`);
    setState(picture ? "idle" : "failed");
  };
  const round = "flex min-h-12 touch-manipulation items-center gap-2 glass rounded-lg px-4 text-[15px] font-medium disabled:opacity-60";
  return (
    <>
      <h2 ref={title} className="sr-only">{kind === "postcard" ? greeting : t("walk.view.photo")}</h2>
      {kind === "postcard" && <div className="absolute inset-0 z-30 grid place-items-center bg-[#0b1a28]/75 p-4 pb-32 max-sm:pb-46 lg:pb-28">
        {card && <img src={card.url} alt={greeting} className="max-h-full min-h-0 max-w-full rounded-sm object-contain shadow-2xl" />}
      </div>}
      {/* Above the credit in the corner, which stays. */}
      <div className="pointer-events-none absolute right-3 bottom-12 left-3 z-30 flex flex-wrap items-center justify-end gap-2 *:pointer-events-auto max-lg:bottom-16">
        <div role="group" aria-label={t("walk.view.photo")} className="flex gap-1 glass rounded-lg p-1">
          {(["photo", "postcard"] as const).map((k) => <button key={k} aria-pressed={k === kind} onClick={() => void choose(k)} className={`flex min-h-10 touch-manipulation items-center gap-1.5 rounded-md px-3.5 text-[15px] font-medium ${k === kind ? "bg-white! text-black" : ""}`}>{k === "postcard" && <Icon path={STAMP} size={18} />}{t(`walk.photo.${k}`)}</button>)}
        </div>
        <button onClick={onClose} title="Esc" className={round}><Icon path="M6 6l12 12M18 6 6 18" />{t("walk.close")}</button>
        <button onClick={() => void save()} disabled={state === "busy"} className={`${round} bg-[#f3c56b]! text-black`}><Icon path={CAMERA} />{t(kind === "photo" ? "walk.photo.save" : "walk.photo.card")}</button>
      </div>
      {state === "failed" && <p role="alert" className="absolute inset-x-6 top-1/3 z-30 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.failed")}</p>}
    </>
  );
}
