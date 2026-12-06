"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Story } from "@/experience/story";
import { useScreenVoice } from "@/lib/voice/screen-voice";
import { useCanListen } from "@/lib/voice/use-voice";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { VoiceButton } from "./voice-button";

const LINE = "First step. Learn at your own pace, one small step at a time. Say come in, or press Come in.";

/** The door: the first thing a new learner sees. One line, one button. */
export function WelcomeScreen() {
  const router = useRouter();
  const [beat, setBeat] = useState(0);
  const canTalk = useCanListen();
  const comeIn = () => router.push("/setup");
  const voice = useScreenVoice({
    line: LINE,
    actions: [{ say: ["come in", "start", "begin", "next", "yes", "open"], run: comeIn }],
    help: "Say come in to start.",
  });

  return (
    <>
      <Story
        beat={beat}
        onBeat={setBeat}
        beats={[
          {
            id: "door",
            scene: "door",
            heading: "First step.",
            children: (
              <>
                <p>Learn at your own pace, one small step at a time.</p>
                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <Button variant="primary" onClick={comeIn}>
                    Come in
                  </Button>
                  {canTalk && <VoiceButton listening={voice.listening} onClick={voice.toggle} />}
                </div>
              </>
            ),
          },
        ]}
      />
      <Announcer text={voice.spoken} />
    </>
  );
}
