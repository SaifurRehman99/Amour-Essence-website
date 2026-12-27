import { google } from '@ai-sdk/google';
import { streamText } from 'ai';

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const result = await streamText({
      model: google('gemini-1.5-flash'),
      system: "You are an AI Fragrance Consultant for Amour Essence. Do not invent products.",
      messages,
    });
    if ((result as any).toDataStreamResponse) {
      return (result as any).toDataStreamResponse();
    }
    return (result as any).toTextStreamResponse();
  } catch (_error) {
    return new Response(JSON.stringify({ error: "Failed to process chat" }), { status: 500 });
  }
}
