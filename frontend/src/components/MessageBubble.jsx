import { useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  X,
  ExternalLink,
  Check,
  Copy,
} from "lucide-react";

import {
  Prism as SyntaxHighlighter,
} from "react-syntax-highlighter";

import {
  oneDark,
} from "react-syntax-highlighter/dist/esm/styles/prism";


function MessageBubble({ role, content, images = [], artifacts = [], inViewer }) {
  const isUser = role === "user";

  const [lightBox, setLightBox] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");
  const [copyError, setCopyError] = useState(false);

  // Copy code to clipboard
  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);

      setCopiedCode(code);
      setCopyError(false);

      setTimeout(() => {
        setCopiedCode("");
      }, 2000);

    } catch (error) {
      console.error("Failed to copy code:", error);
      setCopyError(true);

      setTimeout(() => {
        setCopyError(false);
      }, 2000);
    }
  };

  return (
    <div
      className={`flex ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`w-fit max-w-[92vw] md:max-w-[72%] px-4 py-2.5 rounded-2xl break-words overflow-hidden leading-relaxed ${
          isUser
            ? "bg-linear-to-br from-indigo-500 to-violet-700 text-white rounded-tr-sm"
            : "text-slate-200 rounded-tl-sm"
        }`}
      >

        {/* Generated images */}
        {Array.isArray(images) && images.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-4">
            {images.map((img, i) => (
              <img
                key={i}
                src={img}
                alt={`Generated image ${i + 1}`}
                loading="lazy"
                onClick={() => setLightBox(img)}
                onError={(e) => { e.currentTarget.hidden = true }}
                className="w-40 h-28 rounded-xl object-cover border border-white/10 cursor-zoom-in hover:opacity-90 transition"
              />
            ))}
          </div>
        )}

        {/* Generated code/project files */}
        {Array.isArray(artifacts) && artifacts.length > 0 && (
          <div className={`mt-4 space-y-2 ${inViewer ? "max-lg:hidden" : ""}`}>
            {artifacts.flatMap((artifact) =>
              Array.isArray(artifact.files)
                ? artifact.files.map((file, index) => (
                    <details
                      key={`${artifact.id || artifact.type}-${file.name}-${index}`}
                      className="overflow-hidden rounded-xl border border-white/10 bg-[#111318]"
                    >
                      <summary className="cursor-pointer px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.05]">
                        {file.name || `File ${index + 1}`}
                      </summary>
                      <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words p-4 text-[13px] leading-relaxed text-slate-200">
                        {file.content || ""}
                      </pre>
                    </details>
                  ))
                : []
            )}
          </div>
        )}

        {/* Markdown content */}
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{

            // Headings
            h1: ({ children }) => (
              <h1 className="text-2xl font-bold mt-5 mb-3">
                {children}
              </h1>
            ),

            h2: ({ children }) => (
              <h2 className="text-xl font-semibold mt-4 mb-2">
                {children}
              </h2>
            ),

            h3: ({ children }) => (
              <h3 className="text-lg font-semibold mt-3 mb-2">
                {children}
              </h3>
            ),

            // Paragraph
            p: ({ children }) => (
              <p className="mb-3 whitespace-pre-wrap break-words">
                {children}
              </p>
            ),

            // Lists
            ul: ({ children }) => (
              <ul className="list-disc pl-5 space-y-1 my-2">
                {children}
              </ul>
            ),

            ol: ({ children }) => (
              <ol className="list-decimal pl-5 space-y-1 my-2">
                {children}
              </ol>
            ),

            // Tables
            table: ({ children }) => (
              <div className="overflow-x-auto my-4">
                <table className="min-w-full border border-white/10">
                  {children}
                </table>
              </div>
            ),

            th: ({ children }) => (
              <th className="border border-white/10 bg-white/5 px-3 py-2 text-left">
                {children}
              </th>
            ),

            td: ({ children }) => (
              <td className="border border-white/10 px-3 py-2">
                {children}
              </td>
            ),

            // Links
            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 underline inline-flex items-center gap-1"
              >
                {children}
                <ExternalLink size={14} />
              </a>
            ),

            // Code blocks and inline code
            code: ({ className, children }) => {
              const value = String(children).replace(/\n$/, "");

              const match = /language-(\w+)/.exec(className || "");

              // Inline code
              if (!match) {
                return (
                  <code className="px-1.5 py-0.5 rounded bg-white/10 text-indigo-300">
                    {children}
                  </code>
                );
              }

              const language = match[1];

              // Code block
              return (
                <div className="my-4 overflow-hidden rounded-xl border border-white/10 bg-[#111318]">

                  {/* Code header */}
                  <div className="flex items-center justify-between bg-[#1b1d24] border-b border-white/10 px-4 py-2">

                    <span className="uppercase text-xs text-slate-400">
                      {language}
                    </span>

                    <button
                      type="button"
                      onClick={() => copyCode(value)}
                      className="flex items-center gap-1 text-xs text-slate-300 hover:text-white transition"
                    >
                      {copiedCode === value ? (
                        <>
                          <Check size={14} />
                          Copied
                        </>
                      ) : copyError ? (
                        "Copy failed"
                      ) : (
                        <>
                          <Copy size={14} />
                          Copy
                        </>
                      )}
                    </button>

                  </div>

                  {/* Syntax highlighting */}
                  <SyntaxHighlighter
                    language={language}
                    style={oneDark}
                    wrapLongLines
                    showLineNumbers
                    customStyle={{
                      margin: 0,
                      padding: "16px",
                      backgroundColor: "#0d1117",
                      fontSize: "13px",
                    }}
                  >
                    {value}
                  </SyntaxHighlighter>

                </div>
              );
            },
            img:({src, alt})=>{
              if(!src)return null;
              return (
                <img
                src={src}
                alt={alt || ''}
                loading="lazy"
                onClick={() => setLightBox(src)}
                onError={(e) => { e.currentTarget.hidden = true }}
                className="w-60 h-40 rounded-xl object-cover border border-white/10 cursor-zoom-in hover:opacity-90 transition">
                </img>
              )
            }

          }}
        >
          {content}
        </Markdown>

      </div>

      {/* Image lightbox */}
      {lightBox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightBox(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
        >

          <button
            type="button"
            onClick={() => setLightBox(null)}
            aria-label="Close image preview"
            className="absolute top-5 right-5 text-white/80 hover:text-white rounded-full p-2"
          >
            <X aria-hidden="true" />
          </button>

          <img
            src={lightBox}
            alt="Image preview"
            onClick={(e) => e.stopPropagation()}
            className="max-w-[90vw] max-h-[85vh] rounded-2xl border border-white/10 shadow-2xl object-contain"
          />

        </div>
      )}

    </div>
  );
}

export default MessageBubble;
