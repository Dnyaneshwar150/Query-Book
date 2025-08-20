// app/api/upload/route.ts (Next.js App Router)

import { NextResponse } from "next/server";
import { OpenAIEmbeddings } from "@langchain/openai";
import { QdrantVectorStore } from "@langchain/qdrant";
import { Document } from "@langchain/core/documents";
import { YoutubeLoader } from "@langchain/community/document_loaders/web/youtube";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { CheerioWebBaseLoader } from "@langchain/community/document_loaders/web/cheerio";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import fs from "fs/promises";
import path from "path";
import * as pdfjs from "pdfjs-dist"; // ✅ for pdfjs-dist v5
import { extractYoutubeUrl } from "@/lib/file-processors";

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type");
    let docs: Document[] = [];

    // We still expect JSON, but now we branch on `type`
    if (contentType?.includes("application/json")) {
      const { name, type, content, id, createdAt } = await req.json();

      console.log("Received data:", { name, type, content, id, createdAt });

      /* ---------- 🆕  YOUTUBE BRANCH  ---------------- */
      if (type === "youtube") {
        if (!content) {
          return NextResponse.json(
            { message: "YouTube URL is required" },
            { status: 400 },
          );
        }

        // Load transcript (plus optional video metadata)
        const videoUrl = extractYoutubeUrl(content);
        if (!videoUrl) {
          return NextResponse.json(
            { message: "No valid YouTube link or ID found in content" },
            { status: 400 },
          );
        }

        /* 🆕 pass clean URL to the loader */
        const loader = YoutubeLoader.createFromUrl(videoUrl, {
          language: "en",
          addVideoInfo: true,
        });
        docs = await loader.load(); // returns array of Document objects

        // Attach your own metadata
        docs = docs.map(
          (d) =>
            new Document({
              pageContent: d.pageContent,
              metadata: { ...d.metadata, name, type, id, createdAt },
            }),
        );
      } else if (type === "website") {
        if (!content) {
          return NextResponse.json(
            { message: "Website URL is required" },
            { status: 400 },
          );
        }

        // grab the first URL inside the big `content` string
        const urlMatch = content.match(/https?:\/\/[^\s]+/);
        console.log(urlMatch);
        if (!urlMatch) {
          return NextResponse.json(
            { message: "No valid URL found in content" },
            { status: 400 },
          );
        }
        const siteUrl = urlMatch[0];

        /* Loader that keeps only <p> tags */
        const loader = new CheerioWebBaseLoader(siteUrl, {
          selector: "p", // <- this line means: keep only paragraph text
        });

        docs = await loader.load(); // -> array of Document objects

        // attach your own metadata
        docs = docs.map(
          (d) =>
            new Document({
              pageContent: d.pageContent,
              metadata: { ...d.metadata, name, type, id, createdAt, siteUrl },
            }),
        );
      } else if (type === "pdf") {
        if (!content) {
          return NextResponse.json(
            { message: "PDF content (path or base64) is required" },
            { status: 400 },
          );
        }

        // Temporary file path to store the PDF
        const tempFilePath = path.join(process.cwd(), "temp.pdf");

        // If the content is base64 string, write it to disk
        if (content.startsWith("JVBER")) {
          const buffer = Buffer.from(content, "base64");
          await fs.writeFile(tempFilePath, buffer);
        } else {
          // If it's already a file path, just use it
          await fs.writeFile(tempFilePath, content);
        }

        // Initialize PDFLoader with pdfjs
        const loader = new PDFLoader(tempFilePath, {
          pdfjs: () => Promise.resolve(pdfjs as any),
        });

        docs = await loader.load();

        // Attach your own metadata
        docs = docs.map(
          (d) =>
            new Document({
              pageContent: d.pageContent,
              metadata: { ...d.metadata, name, type, id, createdAt },
            }),
        );

        // Delete temp file after processing
        await fs.unlink(tempFilePath);
      } else {
        /* ---------- 🆕  PLAIN-TEXT BRANCH (unchanged) -- */
        if (!content) {
          return NextResponse.json(
            { message: "Content is required" },
            { status: 400 },
          );
        }

        docs = [
          new Document({
            pageContent: content,
            metadata: { name, type, id, createdAt },
          }),
        ];
      }
    } else {
      return NextResponse.json(
        { message: "Unsupported content type" },
        { status: 400 },
      );
    }

    /* ---------- 🆕  OPTIONAL CHUNKING (good for long videos) ---------- */
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });
    docs = await splitter.splitDocuments(docs);

    /* ---------- 🆕  EMBED & WRITE TO QDRANT  ---------- */
    const embeddings = new OpenAIEmbeddings({
      model: "text-embedding-3-large",
    });

    await QdrantVectorStore.fromDocuments(docs, embeddings, {
      url: "http://localhost:6333",
      collectionName: "chaicode-collection",
    });

    return NextResponse.json({ message: "Data indexed successfully" });
  } catch (error: any) {
    console.error("Error indexing data:", error);
    return NextResponse.json(
      { message: "Failed to index data", error: error.message },
      { status: 500 },
    );
  }
}
