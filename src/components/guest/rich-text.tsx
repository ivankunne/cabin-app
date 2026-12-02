import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * Renders host-written plain text with light structure: blank lines make
 * paragraphs, "- " / "• " lines make bullet lists, "1. " lines make numbered
 * steps, and URLs, phone numbers and emails become links. No HTML is ever
 * interpreted, so host content can't inject markup.
 */

type Block =
  | { type: "p"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const last = blocks.at(-1);
    if (!line) {
      blocks.push({ type: "p", lines: [] });
      continue;
    }
    const bullet = line.match(/^[-•*]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (bullet) {
      if (last?.type === "ul") last.items.push(bullet[1]);
      else blocks.push({ type: "ul", items: [bullet[1]] });
    } else if (numbered) {
      if (last?.type === "ol") last.items.push(numbered[1]);
      else blocks.push({ type: "ol", items: [numbered[1]] });
    } else if (last?.type === "p") {
      last.lines.push(line);
    } else {
      blocks.push({ type: "p", lines: [line] });
    }
  }
  return blocks.filter((b) => (b.type === "p" ? b.lines.length > 0 : b.items.length > 0));
}

// Phone numbers only when written as phone numbers (+47 or spaced groups),
// so door codes and other digit strings stay plain text.
const LINK_PATTERN =
  /(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])|([\w.+-]+@[\w-]+\.[\w.-]+[a-z])|(\+\d{2}\s?\d{2,3}(?:\s?\d{2,3}){2,3}|\b\d{3}\s\d{2}\s\d{3}\b|\b\d{2}\s\d{2}\s\d{2}\s\d{2}\b)/gi;

function linkify(text: string) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    const [value, url, email, phone] = match;
    const index = match.index ?? 0;
    if (index > lastIndex) parts.push(text.slice(lastIndex, index));
    const href = url ? url : email ? `mailto:${email}` : `tel:${phone.replace(/\s/g, "")}`;
    parts.push(
      <a
        key={index}
        href={href}
        className="break-words text-brand underline decoration-brand/40 underline-offset-3 hover:decoration-brand"
        {...(url ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {value}
      </a>,
    );
    lastIndex = index + value.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks = parseBlocks(text);
  return (
    <div className={cn("grid gap-3 text-md text-fg", className)}>
      {blocks.map((block, i) => {
        if (block.type === "p") {
          return (
            <p key={i}>
              {block.lines.map((line, j) => (
                <Fragment key={j}>
                  {j > 0 && <br />}
                  {linkify(line)}
                </Fragment>
              ))}
            </p>
          );
        }
        const List = block.type === "ul" ? "ul" : "ol";
        return (
          <List
            key={i}
            className={cn(
              "grid gap-1.5 pl-5",
              block.type === "ul" ? "list-disc marker:text-brand" : "list-decimal marker:font-medium marker:text-brand",
            )}
          >
            {block.items.map((item, j) => (
              <li key={j} className="pl-1">
                {linkify(item)}
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
