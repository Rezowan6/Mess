export interface ParsedUserAgent {
  label: string;
  isMobile: boolean;
}

// The order matters: Edge and Opera also say "Chrome", and iPhone also says "Mac OS X"
const BROWSERS: [RegExp, string][] = [
  [/Edg\/([\d.]+)/, "Edge"],
  [/OPR\/([\d.]+)/, "Opera"],
  [/Firefox\/([\d.]+)/, "Firefox"],
  [/Chrome\/([\d.]+)/, "Chrome"],
  [/Version\/([\d.]+).*Safari/, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/Windows NT/, "Windows"],
  [/Android/, "Android"],
  [/iPhone|iPad|iPod/, "iOS"],
  [/Mac OS X/, "macOS"],
  [/Linux/, "Linux"],
];

export const parseUserAgent = (
  userAgent: string | null | undefined,
): ParsedUserAgent | null => {
  if (!userAgent) return null;

  const browser = BROWSERS.map(([pattern, name]) => {
    const match = userAgent.match(pattern);
    return match ? `${name} ${match[1].split(".")[0]}` : null;
  }).find(Boolean);

  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];

  if (!browser && !system) return null;

  return {
    label: [browser, system].filter(Boolean).join(" on "),
    isMobile: /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent),
  };
};
