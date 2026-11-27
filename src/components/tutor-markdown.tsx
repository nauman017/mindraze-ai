import { Fragment } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

function plot(text: string) {
  try {
    const { xLabel, yLabel, points } = JSON.parse(text);
    if (typeof xLabel !== "string" || typeof yLabel !== "string" || !Array.isArray(points) || points.length < 2 || points.length > 40) return null;
    if (!points.every((point) => Array.isArray(point) && point.length === 2 && point.every((value) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) < 1e12))) return null;
    const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
    const axis = (values: number[]) => {
      const min = Math.min(...values), max = Math.max(...values);
      if (min !== max) return [min, max];
      const padding = Math.max(1, Math.abs(min) * 0.1);
      return [min - padding, max + padding];
    };
    const [left, right] = axis(xs), [bottom, top] = axis(ys);
    const coordinates = points.map(([x, y]) => `${60 + 300 * (x - left) / (right - left)},${180 - 150 * (y - bottom) / (top - bottom)}`).join(" ");
    return <figure><svg viewBox="0 0 400 225" role="img" aria-label={`${yLabel} against ${xLabel}`} style={{ width: "100%", maxWidth: 480 }}>
      <path d="M60 25V180H365" fill="none" stroke="currentColor" />
      <polyline points={coordinates} fill="none" stroke="currentColor" strokeWidth="2" />
      <g fill="currentColor" fontSize="11"><text x="60" y="196">{left}</text><text x="360" y="196" textAnchor="end">{right}</text><text x="55" y="33" textAnchor="end">{top}</text><text x="55" y="180" textAnchor="end">{bottom}</text><text x="210" y="217" textAnchor="middle">{xLabel.slice(0, 40)}</text><text x="60" y="15">{yLabel.slice(0, 40)}</text></g>
    </svg><figcaption>Illustrative graph · {yLabel.slice(0, 40)} against {xLabel.slice(0, 40)}</figcaption></figure>;
  } catch { return null; }
}

function MathText({ tex, display = false }: { tex: string; display?: boolean }) {
  const source = tex.replace(/\\\\(?=[{}%]|[A-Za-z]+(?:\b|{))/g, "\\").trim();
  let html: string;
  try {
    html = katex.renderToString(source, { displayMode: display, trust: false, strict: "ignore", maxExpand: 100, maxSize: 12 });
  } catch {
    return <span className="study-math-unavailable">Formula could not be displayed.</span>;
  }
  return <span className={display ? "study-math-block" : "study-math-inline"} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function StudyInline({ text }: { text: string }) {
  const tokens = /(\x60[^\x60]+\x60|\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\(.+?\\\)|(?<!\\)\$(?!\s)[^\n$]+?(?<!\\)\$|\*\*[^*]+\*\*|\*[^*\n]+\*|<(?:sup|sub)>[^<>]+<\/(?:sup|sub)>|(?<=[\p{L}\p{N}])[_^](?:\{[^{}\n]+\}|[+-]?\d+|\p{L}(?![\p{L}\p{N}])))/gu;
  return text.split(tokens).filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}><StudyInline text={part.slice(2, -2)} /></strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}><StudyInline text={part.slice(1, -1)} /></em>;
    if (/^\x60[^\x60]+\x60$/.test(part)) return <code key={index}>{part.slice(1, -1)}</code>;
    if (/^\$\$[\s\S]+\$\$$|^\\\[[\s\S]+\\\]$/.test(part)) return <MathText key={index} tex={part.slice(2, -2)} display />;
    if (/^\\\(.+\\\)$/.test(part)) return <MathText key={index} tex={part.slice(2, -2)} />;
    if (/^\$[^$\n]+\$$/.test(part)) return <MathText key={index} tex={part.slice(1, -1)} />;
    const script = part.match(/^<(sup|sub)>([^<>]+)<\/\1>$/);
    if (script) {
      const Tag = script[1] as "sub" | "sup";
      return <Tag key={index}>{script[2]}</Tag>;
    }
    if (/^[_^](?:\{[^{}\n]+\}|[+-]?\d+|\p{L})$/u.test(part)) {
      const Tag = part[0] === "_" ? "sub" : "sup";
      return <Tag key={index}>{part.slice(1).replace(/^\{|\}$/g, "")}</Tag>;
    }
    return <Fragment key={index}>{part.replace(/\\([{}%$*_])/g, "$1")}</Fragment>;
  });
}

function parseTable(lines: string[]) {
  const rows = lines.map((line) => {
    const cells = [""];
    for (const part of line.split(/(\$[^$]+\$|\\\(.+?\\\)|\x60[^\x60]+\x60|\\\||\|)/g)) {
      if (part === "|") cells.push("");
      else cells[cells.length - 1] += part === "\\|" ? "|" : part;
    }
    return cells.map((cell) => cell.trim()).filter((cell, index, array) => !(index === 0 && cell === "") && !(index === array.length - 1 && cell === ""));
  });
  if (rows.length < 2) return null;
  if (!rows[1].every((cell) => /^:?-+:?$/.test(cell))) return null;
  return { header: rows[0], body: rows.slice(2) };
}

export function TutorMarkdown({ text }: { text: string }) {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[][] } | undefined;
  let tableLines: string[] = [];
  const standaloneMath = (value: string) => /^(?:\$[^$]+\$|\$\$.+\$\$|\\\(.+\\\)|\\\[.+\\\])$/.test(value);
  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(<Tag key={"list-" + blocks.length}>{list.items.map(([item, ...details], i) => <li key={i}>
      <StudyInline text={item} />{details.map((value, index) => <p key={index}><StudyInline text={value} /></p>)}
    </li>)}</Tag>);
    list = undefined;
  };
  const flushTable = () => {
    if (!tableLines.length) return;
    const table = parseTable(tableLines);
    if (table) {
      blocks.push(
        <table key={"table-" + blocks.length} className="lesson-table">
          <thead><tr>{table.header.map((cell, index) => <th key={index}><StudyInline text={cell} /></th>)}</tr></thead>
          <tbody>{table.body.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}><StudyInline text={cell} /></td>)}</tr>)}</tbody>
        </table>
      );
    } else {
      tableLines.forEach((line, index) => blocks.push(<p key={"tableline-" + blocks.length + "-" + index}><StudyInline text={line} /></p>));
    }
    tableLines = [];
  };
  for (let index = 0; index < lines.length; index++) {
    const raw = lines[index];
    const line = raw.trim();
    const fence = line.match(/^\x60{3}([\w-]*)\s*$/);
    if (fence) {
      const end = lines.findIndex((value, i) => i > index && value.trim() === "\x60\x60\x60");
      if (end > index) {
        flushList(); flushTable();
        const body = lines.slice(index + 1, end).join("\n");
        const graph = fence[1] === "plot" ? plot(body) : null;
        blocks.push(<Fragment key={index}>{graph ?? <pre><code>{body}</code></pre>}</Fragment>);
        index = end;
        continue;
      }
    }
    if (/^\\?(?:-{3,}|\*{3,}|_{3,})$/.test(line)) {
      flushList(); flushTable();
      blocks.push(<hr key={index} />);
      continue;
    }
    const closing = line === "$$" ? "$$" : line === "\\[" ? "\\]" : undefined;
    if (closing) {
      const end = lines.findIndex((value, i) => i > index && value.trim() === closing);
      if (end > index) {
        flushList(); flushTable();
        blocks.push(<MathText key={index} tex={lines.slice(index + 1, end).join("\n")} display />);
        index = end;
        continue;
      }
    }
    if (line.startsWith("|")) {
      flushList();
      tableLines.push(line);
      continue;
    }
    flushTable();
    const item = line.match(/^(?:[-+*]\s+|\d+[.)]\s+)(.+)$/);
    if (item) {
      const ordered = /^\d/.test(line);
      if (list && list.ordered !== ordered) flushList();
      list ??= { ordered, items: [] };
      list.items.push([item[1]]);
      continue;
    }
    if (!line) {
      const next = lines.slice(index + 1).find((value) => value.trim())?.trim() ?? "";
      if (list && !/^(?:[-+*]\s+|\d+[.)]\s+)/.test(next) && !standaloneMath(next)) flushList();
      continue;
    }
    if (list && (standaloneMath(line) || /^ {2,}\S/.test(raw))) {
      list.items.at(-1)?.push(line);
      continue;
    }
    flushList();
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const Tag = `h${level + 1}` as "h2" | "h3" | "h4" | "h5";
      blocks.push(<Tag key={index}><StudyInline text={heading[2]} /></Tag>);
    } else blocks.push(<p key={index}><StudyInline text={line} /></p>);
  }
  flushList();
  flushTable();
  return <div className="tutor-rich-text">{blocks}</div>;
}
