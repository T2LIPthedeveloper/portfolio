import { promises as fs } from "fs";
import path from "path";
import { unstable_cache } from "next/cache";
import { extractText, getDocumentProxy } from "unpdf";

const RESUME_PATH = path.join(process.cwd(), "public/resumes/Atul Parida.pdf");

async function readResumeText(): Promise<string> {
  const file = await fs.readFile(RESUME_PATH);
  const pdf = await getDocumentProxy(new Uint8Array(file));
  const { text } = await extractText(pdf, { mergePages: true });
  const resume = (Array.isArray(text) ? text.join("\n") : text).replace(/\n{3,}/g, "\n\n").trim();

  if (!resume) {
    throw new Error("Resume PDF did not contain extractable text.");
  }

  return resume;
}

export const getResumeText = unstable_cache(readResumeText, ["resume-text"], {
  revalidate: 3600,
  tags: ["content"],
});
