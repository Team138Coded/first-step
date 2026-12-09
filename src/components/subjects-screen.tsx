"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { baselineBank, baselineDomains, curriculumFor } from "@/data";
import { baselineProfile, baselineView, type DomainProfile } from "@/lib/engine/baseline";
import { suggest } from "@/lib/engine/suggest";
import { useBaseline } from "@/lib/store/baseline";
import { useCourses } from "@/lib/store/courses";
import { optionPhrases } from "@/lib/voice/commands";
import { orList } from "@/lib/voice/phrases";
import { useScreenVoice, type VoiceAction } from "@/lib/voice/screen-voice";
import { useCanListen } from "@/lib/voice/use-voice";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { MOMENT_LINE, useChapterOnOpen } from "./chapter-on-open";
import { FocusHeading, SceneCard } from "./scene-card";
import { VoiceButton } from "./voice-button";

const nameOf = (id: string) => baselineDomains.find((d) => d.id === id)?.name ?? id;

/**
 * Where to start: three suggested subjects, each with one plain reason, from the
 * baseline profile. Suggestions, never locks: every other subject is one step away.
 * Subjects whose lessons aren't written yet say so plainly.
 */
export function SubjectsScreen() {
  const router = useRouter();
  const [baseline] = useBaseline();
  const [courses, choose] = useCourses();
  const canTalk = useCanListen();
  const heading = useRef<HTMLHeadingElement>(null);

  const ready = baseline && baselineView(baseline, baselineBank).kind === "done";
  const profile: DomainProfile[] = ready ? baselineProfile(baseline.answers, baselineBank).domains : [];
  const suggestions = suggest(profile);
  const others = profile.filter((d) => !suggestions.some((s) => s.subjectId === d.domain));
  const carryOn = courses?.chosen.find((id) => curriculumFor(id));

  // The baseline comes first: Learn opens once it is done.
  useEffect(() => {
    if (baseline && !ready) router.replace("/baseline");
  }, [baseline, ready, router]);

  function open(subjectId: string) {
    const level = profile.find((d) => d.domain === subjectId)?.level ?? "starting";
    choose(subjectId, level);
    router.push(`/learn/${subjectId}`);
  }

  const openable = profile.filter((d) => curriculumFor(d.domain));
  const actions: VoiceAction[] = [
    ...openable.map((d) => ({ say: [...optionPhrases(nameOf(d.domain)), d.domain], run: () => open(d.domain) })),
    ...(carryOn ? [{ say: ["carry on", "continue"], run: () => open(carryOn) }] : []),
  ];
  const line = [
    carryOn ? `Say carry on to continue ${nameOf(carryOn)}.` : "",
    `Suggested: ${suggestions.map((s) => `${nameOf(s.subjectId)}. ${s.reason}`).join(" ")}`,
    openable.length ? `You can say ${orList(openable.map((d) => nameOf(d.domain)))}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  // Chapter 3, if Learn opened after an earlier baseline (it shows once ever).
  const chapter = useChapterOnOpen("chapter-3");
  const voice = useScreenVoice({
    line: chapter.showing ? MOMENT_LINE : line,
    actions: chapter.showing ? chapter.actions : actions,
    help: "Say the name of a subject, or say again to hear them.",
  });

  if (!courses || !ready) return null;

  const talk = canTalk && <VoiceButton listening={voice.listening} onClick={voice.toggle} />;

  return (
    <>
      <SceneCard scene="hallway">
        <FocusHeading refTo={heading}>Where would you like to start?</FocusHeading>
        {carryOn && (
          <div className="mt-6">
            <Button variant="primary" onClick={() => open(carryOn)}>
              Carry on with {nameOf(carryOn)}
            </Button>
          </div>
        )}
        <p className="mt-4">These subjects might fit you well. You can choose any subject, now or later.</p>
        <ul className="mt-6 grid grid-cols-1 gap-6">
          {suggestions.map((s) => (
            <SubjectChoice key={s.subjectId} id={s.subjectId} reason={s.reason} onOpen={open} />
          ))}
        </ul>
        {others.length > 0 && (
          <details className="mt-8">
            <summary className="flex min-h-12 cursor-pointer items-center font-bold text-fold-deep underline decoration-2 underline-offset-4">
              Other subjects
            </summary>
            <ul className="mt-4 grid grid-cols-1 gap-6">
              {others.map((d) => (
                <SubjectChoice key={d.domain} id={d.domain} reason={d.reason} onOpen={open} />
              ))}
            </ul>
          </details>
        )}
        <p className="mt-8 text-small text-ink-soft">The lessons are samples for now. Educators will write and check the real ones.</p>
        {talk && <div className="mt-6">{talk}</div>}
      </SceneCard>
      {chapter.moment}
      <Announcer text={voice.spoken} />
    </>
  );
}

function SubjectChoice({ id, reason, onOpen }: { id: string; reason: string; onOpen: (id: string) => void }) {
  const written = curriculumFor(id);
  return (
    <li className="grid min-w-0 grid-cols-1 gap-2 border-t-2 border-ink/20 pt-4">
      <h2 className="font-bold">{nameOf(id)}</h2>
      <p>{reason}</p>
      {written ? (
        <div className="mt-2">
          <Button onClick={() => onOpen(id)}>Start {nameOf(id)}</Button>
        </div>
      ) : (
        <p className="text-small text-ink-soft">Lessons for this subject aren&apos;t written yet.</p>
      )}
    </li>
  );
}
