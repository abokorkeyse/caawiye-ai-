import { jsPDF } from "jspdf";

type ExportableConversation = {
  title: string;
  messages: Array<{ role: string; content: string; createdAt: string }>;
};

function renderMarkdown(conversation: ExportableConversation) {
  const lines = [`# ${conversation.title}`, ""];
  for (const message of conversation.messages) {
    lines.push(`## ${message.role}`, "", message.content, "");
  }
  return lines.join("\n");
}

function download(name: string, mime: string, content: BlobPart) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportConversation(
  conversation: ExportableConversation,
  format: "markdown" | "txt" | "pdf",
) {
  const safeTitle = conversation.title.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  const markdown = renderMarkdown(conversation);

  if (format === "pdf") {
    const doc = new jsPDF();
    const text = doc.splitTextToSize(markdown, 180);
    doc.text(text, 15, 18);
    doc.save(`${safeTitle}.pdf`);
    return;
  }

  download(
    `${safeTitle}.${format === "markdown" ? "md" : "txt"}`,
    "text/plain;charset=utf-8",
    format === "markdown" ? markdown : markdown.replace(/^#+\s/gm, ""),
  );
}
