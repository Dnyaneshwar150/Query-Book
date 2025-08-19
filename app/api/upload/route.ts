// app/api/upload/route.ts (for Next.js App Router)

import { NextResponse } from "next/server";
import { OpenAIEmbeddings } from "@langchain/openai";
import { QdrantVectorStore } from "@langchain/qdrant";
import { Document } from "@langchain/core/documents";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";

export async function POST(req: Request) {
  try {
    // 1. Parse request body (JSON sent by frontend)
    const { name, type, content, id, createdAt } = await req.json();

    // 2. Validate that content exists
    if (!content) {
      return NextResponse.json(
        { message: "Content is required" },
        { status: 400 },
      );
    }

    // 3. Wrap the text content into a LangChain Document
    const docs = [
      new Document({
        pageContent: content, // actual text we want to embed
        metadata: { name, type, id, createdAt }, // extra info for filtering/searching later
      }),
    ];

    // 4. Initialize OpenAI embeddings generator
    const embeddings = new OpenAIEmbeddings({
      model: "text-embedding-3-large", // OpenAI model used for embeddings
    });

    // 5. Store embeddings in Qdrant vector database
    await QdrantVectorStore.fromDocuments(docs, embeddings, {
      url: "http://localhost:6333", // Qdrant instance URL
      collectionName: "chaicode-collection", // collection where vectors are stored
    });

    // 6. Send success response
    return NextResponse.json({ message: "Text indexed successfully" });
  } catch (error: any) {
    // 7. Handle errors gracefully
    console.error("Error indexing text:", error);
    return NextResponse.json(
      { message: "Failed to index text", error: error.message },
      { status: 500 },
    );
  }
}
