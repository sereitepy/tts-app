import { NextRequest, NextResponse } from "next/server";

// Available voices — replace with your TTS provider's actual voice list
export const VOICES = [
  { id: "en-US-AriaNeural", name: "Aria (US English)", lang: "en-US" },
  { id: "en-US-GuyNeural", name: "Guy (US English)", lang: "en-US" },
  { id: "en-GB-SoniaNeural", name: "Sonia (British)", lang: "en-GB" },
  { id: "en-GB-RyanNeural", name: "Ryan (British)", lang: "en-GB" },
  { id: "fr-FR-DeniseNeural", name: "Denise (French)", lang: "fr-FR" },
  { id: "es-ES-ElviraNeural", name: "Elvira (Spanish)", lang: "es-ES" },
  { id: "ja-JP-NanamiNeural", name: "Nanami (Japanese)", lang: "ja-JP" },
  { id: "km-KH-PisethNeural", name: "Piseth (Khmer)", lang: "km-KH" },
];

export async function POST(req: NextRequest) {
  try {
    const { text, voice, jobId } = await req.json();

    if (!text || !voice) {
      return NextResponse.json({ error: "text and voice are required" }, { status: 400 });
    }

    // -----------------------------------------------------------------------
    // REPLACE THIS SECTION with your actual TTS provider call.
    // Examples: Azure Cognitive Services, ElevenLabs, Google Cloud TTS, etc.
    //
    // const response = await fetch(`${process.env.TTS_API_BASE_URL}/synthesize`, {
    //   method: "POST",
    //   headers: {
    //     "Ocp-Apim-Subscription-Key": process.env.TTS_API_KEY!,
    //     "Content-Type": "application/json",
    //   },
    //   body: JSON.stringify({ text, voice }),
    // });
    // const audioBuffer = await response.arrayBuffer();
    // const audioBase64 = Buffer.from(audioBuffer).toString("base64");
    // const durationMinutes = estimateDuration(text); // chars / avg_chars_per_min
    //
    // return NextResponse.json({
    //   jobId,
    //   audioBase64,
    //   mimeType: "audio/mpeg",
    //   durationMinutes,
    //   status: "success",
    // });
    // -----------------------------------------------------------------------

    // MOCK response for development (returns a short silent audio in base64)
    const mockDurationMinutes = Math.max(0.1, text.length / 800);

    return NextResponse.json({
      jobId,
      audioUrl: null, // In real impl, return a URL or base64
      audioBase64: null, // base64 string of audio bytes
      mimeType: "audio/mpeg",
      durationMinutes: mockDurationMinutes,
      status: "success",
      message: "TTS API not yet configured — replace mock in /app/api/tts/route.ts",
    });
  } catch (err) {
    console.error("TTS error:", err);
    return NextResponse.json({ error: "TTS generation failed", status: "fail" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ voices: VOICES });
}
