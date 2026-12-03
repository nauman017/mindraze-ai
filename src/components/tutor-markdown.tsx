import { Fragment } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

function plot(text: string) {
  try {
    const { xLabel, yLabel, points, labels, second, mode } = JSON.parse(text);
    const validPoints = (series: unknown): series is [number, number][] =>
      Array.isArray(series) && series.length >= 2 && series.length <= 40 &&
      series.every((point) => Array.isArray(point) && point.length === 2 && point.every((value) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) < 1e12));
    if (typeof xLabel !== "string" || typeof yLabel !== "string" || !validPoints(points)) return null;
    const comparison = validPoints(second) && Array.isArray(labels) && labels.length === 2 && labels.every((label) => typeof label === "string");
    const scatter = mode === "scatter";
    const box = mode === "box";
    const all = comparison ? [...points, ...second] : points;
    const xs = all.map(([x]) => x), ys = all.map(([, y]) => y);
    const axis = (values: number[]) => {
      const min = Math.min(...values), max = Math.max(...values);
      if (min !== max) return [min, max];
      const padding = Math.max(1, Math.abs(min) * 0.1);
      return [min - padding, max + padding];
    };
    const [left, right] = axis(xs), [bottom, top] = axis(ys);
    const plotX = (x: number) => 60 + 300 * (x - left) / (right - left);
    const plotY = (y: number) => 180 - 150 * (y - bottom) / (top - bottom);
    const coordinates = (series: [number, number][]) => series.map(([x, y]) => `${plotX(x)},${plotY(y)}`).join(" ");
    return <figure><svg viewBox="0 0 400 225" role="img" aria-label={`${yLabel} against ${xLabel}`} style={{ width: "100%", maxWidth: 480 }}>
      <path d={box ? "M60 180H365" : "M60 25V180H365"} fill="none" stroke="currentColor" />
      {left < 0 && right > 0 && <line x1={plotX(0)} y1="30" x2={plotX(0)} y2="180" stroke="currentColor" opacity=".35" />}
      {bottom < 0 && top > 0 && <line x1="60" y1={plotY(0)} x2="360" y2={plotY(0)} stroke="currentColor" opacity=".35" />}
      {scatter
        ? points.map(([x, y], index) => <circle key={index} cx={plotX(x)} cy={plotY(y)} r="3" fill="currentColor" />)
        : <polyline points={coordinates(points)} fill="none" stroke="currentColor" strokeWidth="2" />}
      {comparison && <polyline points={coordinates(second)} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" />}
      <g fill="currentColor" fontSize="11">
        <text x="60" y="196">{left}</text><text x="360" y="196" textAnchor="end">{right}</text>
        {!box && <><text x="55" y="33" textAnchor="end">{top}</text><text x="55" y="180" textAnchor="end">{bottom}</text></>}
        <text x="210" y="217" textAnchor="middle">{xLabel.slice(0, 40)}</text><text x="60" y="15">{yLabel.slice(0, 40)}</text>
      </g>
    </svg><figcaption>{comparison
      ? <>{labels[0].slice(0, 40)} ({scatter ? "points" : "solid"}), {labels[1].slice(0, 40)} (dashed)</>
      : <>{yLabel.slice(0, 40)} against {xLabel.slice(0, 40)}</>}</figcaption></figure>;
  } catch { return null; }
}

const delimitedMath = String.raw`\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\(.+?\\\)|(?<!\\)\$(?!\s)[^\n$]+?(?<!\\)\$`;
const inlineCode = /\x60[^\x60]+\x60/.source;
const groupedCommand = /(?:dfrac|tfrac|frac|binom|sqrt|overline|underline)/.source;
const bareGroupedCommand = String.raw`(?<![\p{L}\p{N}\\])\\{0,2}(${groupedCommand})(?=[ \t]*(?:\{|\[))`;
const bareOperator = /\\{1,2}(?:times|div|cdot|pm|mp|leq?|geq?|neq|approx|rightarrow|infty|theta|alpha|beta|pi|sigma|sum|prod|int|sin|cos|tan)(?![A-Za-z])/.source;

function bracedEnd(text: string, start: number, limit: number) {
  if (text[start] !== "{") return -1;
  let depth = 1;
  for (let index = start + 1; index < limit && text[index] !== "\n"; index++) {
    if (text[index] === "\\" && /[{}\\]/.test(text[index + 1] ?? "")) index++;
    else if (text[index] === "{") depth++;
    else if (text[index] === "}" && --depth === 0) return index + 1;
  }
  return -1;
}

function recoverBareMath(text: string) {
  const matches = new RegExp([inlineCode, delimitedMath, bareGroupedCommand, bareOperator].join("|"), "gu");
  let result = "";
  let previous = 0;
  for (let match = matches.exec(text); match; match = matches.exec(text)) {
    const token = match[0];
    if (/^[`$]|^\\[[(]/.test(token)) continue;
    const command = match[1];
    const limit = Math.min(match.index + 2048, text.length);
    let end = matches.lastIndex;
    if (command) {
      if (command === "sqrt") end += /^[ \t]*\[[^\]\n]{1,32}\]/.exec(text.slice(end, end + 120))?.[0].length ?? 0;
      const groupCount = /frac$|^binom$/.test(command) ? 2 : 1;
      for (let group = 0; group < groupCount; group++) {
        end += /^[ \t]*/.exec(text.slice(end, end + 120))?.[0].length ?? 0;
        end = bracedEnd(text, end, limit);
        if (end === -1) break;
      }
      if (end === -1) continue;
    }
    while (text[end] === "_" || text[end] === "^") {
      const start = end + 1;
      const atom = /^(?:\\[A-Za-z]+|\p{L}|\d)/u.exec(text.slice(start, Math.min(limit, start + 120)));
      const suffix = atom ? start + atom[0].length : bracedEnd(text, start, limit);
      if (suffix === -1) break;
      end = suffix;
    }
    const source = text.slice(match.index, end);
    result += text.slice(previous, match.index) + "$" + (source.startsWith("\\") ? source : "\\" + source) + "$";
    previous = end;
    matches.lastIndex = end;
  }
  return result + text.slice(previous);
}

function MathText({ tex, display = false }: { tex: string; display?: boolean }) {
  const source = tex.replace(/\\\\(?=[{}%]|[A-Za-z]+(?:\b|{))/g, "\\")
    .replace(new RegExp(String.raw`(?<![\p{L}\p{N}\\])(${groupedCommand})(?=[ \t]*(?:\{|\[))`, "gu"), "\\$1").trim();
  let html: string;
  try {
    html = katex.renderToString(source, { displayMode: display, trust: false, strict: "ignore", maxExpand: 100, maxSize: 12 });
  } catch {
    return <span className="study-math-unavailable">Formula could not be displayed.</span>;
  }
  return <span className={display ? "study-math-block" : "study-math-inline"} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function StudyInline({ text }: { text: string }) {
  const tokens = new RegExp("(" + [inlineCode, delimitedMath, /\*\*[^*]+\*\*|\*[^*\n]+\*|<(?:sup|sub)>[^<>]+<\/(?:sup|sub)>|(?<=[\p{L}\p{N}])[_^](?:\{[^{}\n]+\}|[+-]?\d+|\p{L}(?![\p{L}\p{N}]))/u.source].join("|") + ")", "gu");
  return recoverBareMath(text).split(tokens).filter(Boolean).map((part, index) => {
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
    for (const part of recoverBareMath(line).split(/(\$[^$]+\$|\\\(.+?\\\)|\x60[^\x60]+\x60|\\\||\|)/g)) {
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
