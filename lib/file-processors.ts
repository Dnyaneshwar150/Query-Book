// File processing utilities for different source types

export interface ProcessedContent {
  content: string;
  metadata: {
    title?: string;
    author?: string;
    pages?: number;
    rows?: number;
    duration?: string;
    url?: string;
  };
}

/**
 * Parse PDF files (stub implementation)
 * In a real implementation, you'd use a library like pdf-parse or PDF.js
 */
export async function parsePDF(file: File): Promise<ProcessedContent> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      // This is a stub - in reality you'd use PDF.js or similar
      const content = `[PDF Content from ${file.name}]\n\nThis is a simulated PDF parsing result. In a real implementation, this would extract actual text content from the PDF file using libraries like PDF.js or pdf-parse.`;

      resolve({
        content,
        metadata: {
          title: file.name.replace(".pdf", ""),
          pages: Math.floor(Math.random() * 50) + 1, // Simulated page count
        },
      });
    };
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Parse CSV files and convert to structured text
 */
export async function parseCSV(file: File): Promise<ProcessedContent> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const csvText = e.target?.result as string;
      const lines = csvText.split("\n").filter((line) => line.trim());

      if (lines.length === 0) {
        resolve({
          content: "Empty CSV file",
          metadata: { rows: 0 },
        });
        return;
      }

      // Parse CSV headers and data
      const headers = lines[0]
        .split(",")
        .map((h) => h.trim().replace(/"/g, ""));
      const dataRows = lines.slice(1);

      // Convert to readable format
      let content = `CSV Data from ${file.name}\n\n`;
      content += `Headers: ${headers.join(", ")}\n\n`;
      content += `Sample Data:\n`;

      // Show first 10 rows as examples
      const sampleRows = dataRows.slice(0, 10);
      sampleRows.forEach((row, index) => {
        const values = row.split(",").map((v) => v.trim().replace(/"/g, ""));
        content += `Row ${index + 1}:\n`;
        headers.forEach((header, i) => {
          content += `  ${header}: ${values[i] || "N/A"}\n`;
        });
        content += "\n";
      });

      if (dataRows.length > 10) {
        content += `... and ${dataRows.length - 10} more rows\n`;
      }

      resolve({
        content,
        metadata: {
          title: file.name.replace(".csv", ""),
          rows: dataRows.length,
        },
      });
    };
    reader.readAsText(file);
  });
}

/**
 * Parse text files (markdown, txt, etc.)
 */
export async function parseTextFile(file: File): Promise<ProcessedContent> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = (e.target?.result as string) || "";

      resolve({
        content,
        metadata: {
          title: file.name,
        },
      });
    };
    reader.readAsText(file);
  });
}

/**
 * Process YouTube URLs and extract metadata
 */
export async function processYouTubeURL(
  url: string,
): Promise<ProcessedContent> {
  // Extract video ID from various YouTube URL formats
  const videoIdMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
  );
  const videoId = videoIdMatch ? videoIdMatch[1] : null;

  if (!videoId) {
    return {
      content: `Invalid YouTube URL: ${url}`,
      metadata: { url },
    };
  }

  // In a real implementation, you'd use YouTube API to get actual metadata
  const content = `YouTube Video: ${url}\n\nVideo ID: ${videoId}\n\nThis is a simulated YouTube content extraction. In a real implementation, you would:\n1. Use YouTube Data API to get video metadata (title, description, duration)\n2. Optionally use speech-to-text services to get video transcript\n3. Extract key information for AI processing`;

  return {
    content,
    metadata: {
      title: `YouTube Video (${videoId})`,
      url,
      duration: "10:30", // Simulated duration
    },
  };
}

/**
 * Process website URLs and extract content
 */
export async function processWebsiteURL(
  url: string,
): Promise<ProcessedContent> {
  try {
    // In a real implementation, you'd use a web scraping service or API
    // For now, we'll simulate the process
    const content = `Website Content from: ${url}\n\nThis is a simulated website content extraction. In a real implementation, you would:\n1. Fetch the webpage content\n2. Parse HTML and extract main text content\n3. Remove navigation, ads, and other non-content elements\n4. Structure the content for AI processing\n\nThe extracted content would include the main article text, headings, and relevant metadata.`;

    return {
      content,
      metadata: {
        title: `Website: ${new URL(url).hostname}`,
        url,
      },
    };
  } catch (error) {
    return {
      content: `Error processing website URL: ${url}\nError: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      metadata: { url },
    };
  }
}

/**
 * Process audio files (stub implementation)
 */
export async function processAudioFile(file: File): Promise<ProcessedContent> {
  return new Promise((resolve) => {
    // In a real implementation, you'd use speech-to-text services
    const content = `Audio File: ${file.name}\n\nThis is a simulated audio processing result. In a real implementation, you would:\n1. Use speech-to-text services (like OpenAI Whisper, Google Speech-to-Text, etc.)\n2. Convert audio to text transcript\n3. Identify speakers if multiple people\n4. Add timestamps for key sections\n\nThe processed content would include the full transcript with speaker identification and timestamps.`;

    resolve({
      content,
      metadata: {
        title: file.name,
        duration: "15:45", // Simulated duration
      },
    });
  });
}

/**
 * Main file processor that routes to appropriate parser
 */
export async function processFile(file: File): Promise<ProcessedContent> {
  const extension = file.name.toLowerCase().split(".").pop();

  switch (extension) {
    case "pdf":
      return parsePDF(file);
    case "csv":
      return parseCSV(file);
    case "txt":
    case "md":
    case "markdown":
      return parseTextFile(file);
    case "mp3":
    case "wav":
    case "m4a":
      return processAudioFile(file);
    default:
      return parseTextFile(file); // Default to text parsing
  }
}

/**
 * Process URL-based sources
 */
export async function processURL(url: string): Promise<ProcessedContent> {
  const isYoutube = url.includes("youtube.com") || url.includes("youtu.be");

  if (isYoutube) {
    return processYouTubeURL(url);
  } else {
    return processWebsiteURL(url);
  }
}

/**
 * Validate file types and sizes
 */
export function validateFile(file: File): { valid: boolean; error?: string } {
  const maxSize = 50 * 1024 * 1024; // 50MB
  const allowedTypes = [
    "application/pdf",
    "text/plain",
    "text/csv",
    "text/markdown",
    "audio/mpeg",
    "audio/wav",
    "audio/mp4",
  ];

  const allowedExtensions = [
    "pdf",
    "txt",
    "csv",
    "md",
    "markdown",
    "mp3",
    "wav",
    "m4a",
  ];
  const extension = file.name.toLowerCase().split(".").pop();

  if (file.size > maxSize) {
    return { valid: false, error: "File size must be less than 50MB" };
  }

  if (!allowedExtensions.includes(extension || "")) {
    return { valid: false, error: "Unsupported file type" };
  }

  return { valid: true };
}

/**
 * Extract key information for AI processing
 */
export function extractKeyInfo(content: string, type: string): string {
  // Simple key information extraction
  const lines = content.split("\n").filter((line) => line.trim());

  if (lines.length <= 10) {
    return content; // Return full content if short
  }

  // For longer content, create a summary
  const firstParagraph = lines.slice(0, 3).join("\n");
  const lastParagraph = lines.slice(-2).join("\n");

  return `${firstParagraph}\n\n[Content continues...]\n\n${lastParagraph}\n\n[Full content available for detailed analysis]`;
}

export function extractYoutubeUrl(raw: string): string | null {
  // Look for the first https://…youtube.com or youtu.be link
  const urlMatch = raw.match(
    /(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11})/,
  );
  if (urlMatch) return urlMatch[1];

  // Fallback: detect a bare 11-char video ID
  const idMatch = raw.match(/(^|[^A-Za-z0-9_-])([\w-]{11})([^A-Za-z0-9_-]|$)/);
  if (idMatch) return `https://youtu.be/${idMatch[1]}`;

  return null;
}
