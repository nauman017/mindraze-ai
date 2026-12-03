import { createReadStream } from "node:fs";
import { lstat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { solutionDocument } from "@/lib/solution-documents";
import { mathematicsSolutionDirectory } from "@/lib/server/solution-documents";

type Context = { params: Promise<{ file: string }> };

export async function GET(request: Request, { params }: Context) {
  const document = solutionDocument((await params).file);
  if (!document) return new Response(null, { status: 404 });

  const directory = mathematicsSolutionDirectory(document.courseId);
  const editedPath = join(directory, "Edited", document.file);
  const edited = await lstat(editedPath).catch(() => null);
  const hasEditedCopy = edited?.isFile() && edited.size > 0;
  const path = hasEditedCopy ? editedPath : join(directory, document.file);
  const info = hasEditedCopy ? edited : await lstat(path).catch(() => null);
  if (!info?.isFile() || !info.size) return new Response(null, { status: 404 });

  const length = info.size;
  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": 'inline; filename="' + document.file + '"',
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, no-cache",
  });
  const range = request.headers.get("range");
  let start = 0;
  let end = length - 1;
  if (range) {
    const bounds = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (bounds && (bounds[1] || bounds[2])) {
      start = bounds[1] ? Number(bounds[1]) : Math.max(0, length - Number(bounds[2]));
      if (bounds[1] && bounds[2]) end = Math.min(end, Number(bounds[2]));
    }
    if (!bounds || (!bounds[1] && !bounds[2]) || start > end) {
      headers.set("Content-Range", `bytes */${length}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${length}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  const stream = request.method === "HEAD" ? null : Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(stream, { status: range ? 206 : 200, headers });
}

export const HEAD = GET;
