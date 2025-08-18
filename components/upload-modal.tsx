"use client";

import type React from "react";

import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import {
  Upload,
  FileText,
  Link,
  Youtube,
  File,
  Globe,
  FolderOpen,
  Presentation,
  X,
  AlertCircle,
} from "lucide-react";
import {
  processFile,
  processURL,
  validateFile,
  type ProcessedContent,
} from "@/lib/file-processors";

interface Source {
  id: string;
  name: string;
  type: "text" | "pdf" | "csv" | "youtube" | "website";
  content: string;
  createdAt: Date;
}

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSource: (source: Omit<Source, "id" | "createdAt">) => void;
}

export function UploadModal({
  isOpen,
  onClose,
  onAddSource,
}: UploadModalProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "paste" | "link">(
    "upload",
  );
  const [pastedText, setPastedText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (files: FileList) => {
    setIsProcessing(true);
    setError(null);

    try {
      for (const file of Array.from(files)) {
        const validation = validateFile(file);
        if (!validation.valid) {
          setError(validation.error || "Invalid file");
          continue;
        }

        const processed: ProcessedContent = await processFile(file);
        const type = getFileType(file.name);

        onAddSource({
          name: processed.metadata.title || file.name,
          type,
          content: processed.content,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process file");
    } finally {
      setIsProcessing(false);
    }
  };

  const getFileType = (filename: string): "pdf" | "csv" | "text" => {
    const ext = filename.toLowerCase().split(".").pop();
    if (ext === "pdf") return "pdf";
    if (ext === "csv") return "csv";
    return "text";
  };

  const handlePasteText = () => {
    if (!pastedText.trim()) return;

    onAddSource({
      name: `Pasted text (${new Date().toLocaleDateString()})`,
      type: "text",
      content: pastedText,
    });
    setPastedText("");
    onClose();
  };

  const handleAddLink = async () => {
    if (!linkUrl.trim()) return;

    setIsProcessing(true);
    setError(null);

    try {
      const processed: ProcessedContent = await processURL(linkUrl);
      const isYoutube =
        linkUrl.includes("youtube.com") || linkUrl.includes("youtu.be");

      onAddSource({
        name:
          processed.metadata.title || (isYoutube ? "YouTube Video" : "Website"),
        type: isYoutube ? "youtube" : "website",
        content: processed.content,
      });
      setLinkUrl("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process URL");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    if (e.dataTransfer.files) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={onClose}
    >
      <DialogContent className='max-w-2xl bg-background border-border'>
        <DialogHeader>
          <div className='flex items-center justify-between'>
            <DialogTitle className='text-foreground'>Add sources</DialogTitle>
            <Button
              variant='ghost'
              size='sm'
              onClick={onClose}
            >
              <X className='w-4 h-4' />
            </Button>
          </div>
          <p className='text-sm text-muted-foreground'>
            Sources let QueryBook LLM base its responses on the information that
            matters most to you.
          </p>
          <p className='text-xs text-muted-foreground'>
            (Examples: marketing plans, course reading, research notes, meeting
            transcripts, sales documents, etc.)
          </p>
        </DialogHeader>

        <div className='space-y-6'>
          {error && (
            <div className='flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg'>
              <AlertCircle className='w-4 h-4 text-destructive' />
              <p className='text-sm text-destructive'>{error}</p>
            </div>
          )}

          {/* Upload Area */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragOver
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            } ${isProcessing ? "opacity-50 pointer-events-none" : ""}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <Upload className='w-8 h-8 text-muted-foreground mx-auto mb-4' />
            <h3 className='text-lg font-medium text-foreground mb-2'>
              {isProcessing ? "Processing files..." : "Upload sources"}
            </h3>
            <p className='text-muted-foreground mb-4'>
              Drag and drop or{" "}
              <button
                onClick={() => fileInputRef.current?.click()}
                className='text-primary hover:underline'
                disabled={isProcessing}
              >
                choose file
              </button>{" "}
              to upload
            </p>
            <p className='text-xs text-muted-foreground'>
              Supported file types: PDF, .txt, Markdown, CSV, Audio (e.g. mp3)
            </p>
            <input
              ref={fileInputRef}
              type='file'
              multiple
              accept='.pdf,.txt,.md,.csv,.mp3,.wav'
              onChange={(e) =>
                e.target.files && handleFileUpload(e.target.files)
              }
              className='hidden'
              disabled={isProcessing}
            />
          </div>

          {/* Source Type Options */}
          <div className='grid grid-cols-3 gap-4'>
            {/* Google Drive */}
            <Card className='p-4 hover:bg-accent cursor-pointer transition-colors'>
              <div className='flex items-center gap-3'>
                <FolderOpen className='w-5 h-5 text-muted-foreground' />
                <div>
                  <p className='font-medium text-sm'>Google Drive</p>
                </div>
              </div>
              <div className='flex gap-2 mt-3'>
                <Button
                  variant='outline'
                  size='sm'
                  className='text-xs bg-transparent'
                >
                  <FileText className='w-3 h-3 mr-1' />
                  Google Docs
                </Button>
                <Button
                  variant='outline'
                  size='sm'
                  className='text-xs bg-transparent'
                >
                  <Presentation className='w-3 h-3 mr-1' />
                  Google Slides
                </Button>
              </div>
            </Card>

            {/* Link */}
            <Card className='p-4 hover:bg-accent cursor-pointer transition-colors'>
              <div className='flex items-center gap-3 mb-3'>
                <Link className='w-5 h-5 text-muted-foreground' />
                <p className='font-medium text-sm'>Link</p>
              </div>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  className='text-xs bg-transparent'
                  onClick={() => setActiveTab("link")}
                >
                  <Globe className='w-3 h-3 mr-1' />
                  Website
                </Button>
                <Button
                  variant='outline'
                  size='sm'
                  className='text-xs bg-transparent'
                  onClick={() => setActiveTab("link")}
                >
                  <Youtube className='w-3 h-3 mr-1' />
                  YouTube
                </Button>
              </div>
            </Card>

            {/* Paste Text */}
            <Card className='p-4 hover:bg-accent cursor-pointer transition-colors'>
              <div className='flex items-center gap-3 mb-3'>
                <FileText className='w-5 h-5 text-muted-foreground' />
                <p className='font-medium text-sm'>Paste text</p>
              </div>
              <Button
                variant='outline'
                size='sm'
                className='text-xs bg-transparent'
                onClick={() => setActiveTab("paste")}
              >
                <File className='w-3 h-3 mr-1' />
                Copied text
              </Button>
            </Card>
          </div>

          {/* Paste Text Tab */}
          {activeTab === "paste" && (
            <div className='space-y-4'>
              <div>
                <label className='text-sm font-medium text-foreground mb-2 block'>
                  Paste your copied text below to upload as a source in
                </label>
                <Textarea
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder='Paste text here*'
                  className='min-h-32 bg-background border-border'
                  disabled={isProcessing}
                />
              </div>
              <div className='flex justify-end gap-2'>
                <Button
                  variant='outline'
                  onClick={() => setActiveTab("upload")}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handlePasteText}
                  disabled={!pastedText.trim() || isProcessing}
                  className='bg-primary text-primary-foreground'
                >
                  Insert
                </Button>
              </div>
            </div>
          )}

          {/* Link Tab */}
          {activeTab === "link" && (
            <div className='space-y-4'>
              <div>
                <label className='text-sm font-medium text-foreground mb-2 block'>
                  Enter website URL or YouTube link
                </label>
                <Input
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder='https://example.com or https://youtube.com/watch?v=...'
                  className='bg-background border-border'
                  disabled={isProcessing}
                />
              </div>
              <div className='flex justify-end gap-2'>
                <Button
                  variant='outline'
                  onClick={() => setActiveTab("upload")}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddLink}
                  disabled={!linkUrl.trim() || isProcessing}
                  className='bg-primary text-primary-foreground'
                >
                  {isProcessing ? "Processing..." : "Add Link"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
