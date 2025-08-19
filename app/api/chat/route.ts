import { NextResponse } from "next/server";
import { OpenAIEmbeddings } from "@langchain/openai";
import { QdrantVectorStore } from "@langchain/qdrant";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const { query } = await req.json();

    const embeddings = new OpenAIEmbeddings({
      model: "text-embedding-3-large",
    });

    const vectorStore = await QdrantVectorStore.fromExistingCollection(
      embeddings,
      {
        url: "http://localhost:6333",
        collectionName: "chaicode-collection",
      },
    );

    const vectorSearcher = vectorStore.asRetriever({ k: 3 });
    const relevantChunks = await vectorSearcher.invoke(query);

    const SYSTEM_PROMPT = `You are an AI assistant who helps resolving user query based on the context available to you from a text file with the content and page number.

  Only ans based on the available context from text

    Context:
    ${JSON.stringify(relevantChunks)}
    `;

    const response = await client.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: query },
      ],
    });

    return NextResponse.json({
      answer: response.choices[0].message.content,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
