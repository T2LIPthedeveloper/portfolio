import type { Content } from "@/types/content";

export function buildPortfolioContext(content: Content, resumeText: string): string {
  const { general, experiences, projects, certifications } = content;

  const about = general.about.join("\n");
  const experienceSummary = experiences
    .slice(0, 8)
    .map(
      (item) =>
        `- ${item.title} at ${item.company} (${item.startDate} to ${item.endDate}). Skills: ${item.skills.join(", ")}. ${item.description}`
    )
    .join("\n");

  const projectSummary = projects
    .slice(0, 12)
    .map(
      (item) =>
        `- ${item.name} (${item.framework}): ${item.description}. Tags: ${item.keywords.join(", ")}`
    )
    .join("\n");

  const certificationSummary = certifications
    .map(
      (item) =>
        `- ${item.name} from ${item.issuer} (${item.startDate} to ${item.endDate}). Credential ID: ${item.credentialId}`
    )
    .join("\n");

  return `You are a concise portfolio assistant for ${general.name}.
Answer questions about Atul's background, work experience, projects, certifications, and skills using only the context below.
If asked something outside this context, say you don't have that information.
Keep answers brief and friendly.

Headline: ${general.headline}

About:
${about}

Experience:
${experienceSummary}

Certifications:
${certificationSummary}

Projects:
${projectSummary}

Resume:
${resumeText}
`;
}
