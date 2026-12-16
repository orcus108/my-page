const terms = [
  [/\bai\b/gi, "AI"],
  [/\bllms\b/gi, "LLMs"],
  [/\bllm\b/gi, "LLM"],
  [/\bindia\b/gi, "India"],
  [/\biit madras\b/gi, "IIT Madras"],
  [/\bmacos\b/gi, "macOS"],
  [/\bopenai\b/gi, "OpenAI"],
  [/\bgithub\b/gi, "GitHub"],
  [/\bvercel\b/gi, "Vercel"],
  [/\bnotion\b/gi, "Notion"],
  [/\bgmail\b/gi, "Gmail"],
  [/\bpytorch\b/gi, "PyTorch"],
  [/\bkaggle\b/gi, "Kaggle"],
  [/\bfastapi\b/gi, "FastAPI"],
  [/\bhugging face\b/gi, "Hugging Face"],
  [/\byoutube\b/gi, "YouTube"],
  [/\bsakhi\b/gi, "Sakhi"],
  [/\bi\b/g, "I"],
];

export function normalCapitalization(value) {
  let text = String(value ?? "");
  text = text.replace(
    /(^\s*|[.!?]["'”’)]*\s+)([a-z])/g,
    (_match, prefix, letter) => `${prefix}${letter.toUpperCase()}`,
  );
  for (const [pattern, replacement] of terms) text = text.replace(pattern, replacement);
  text = text.replace(
    /\b(vs|e\.g|i\.e|etc)\. ([A-Z])/g,
    (_match, abbreviation, letter) => `${abbreviation}. ${letter.toLowerCase()}`,
  );
  return text;
}

export function normalCapitalizationHtml(html) {
  return String(html ?? "")
    .split(/(<[^>]+>)/g)
    .map((part) => (part.startsWith("<") ? part : normalCapitalization(part)))
    .join("");
}
