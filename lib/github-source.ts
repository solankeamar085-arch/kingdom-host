const GITHUB_API = "https://api.github.com";

export type SourceInspection = {
  owner: string;
  repository: string;
  defaultBranch: string;
  commitSha: string;
  fileCount: number;
  truncated: boolean;
  rootFiles: string[];
  hasPackageJson: boolean;
  hasRequirements: boolean;
  hasEntryPoint: boolean;
};

export function normalizePublicGitHubUrl(input: string) {
  const parsed = new URL(input.trim());
  const parts = parsed.pathname.replace(/\\.git$/, "").split("/").filter(Boolean);
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname.toLowerCase() !== "github.com" ||
    parsed.username ||
    parsed.password ||
    parsed.port ||
    parts.length !== 2 ||
    parts.some((part) => !/^[A-Za-z0-9_.-]+$/.test(part))
  ) {
    throw new Error("Enter a valid public GitHub repository URL (https://github.com/owner/repository).");
  }
  return { owner: parts[0], repository: parts[1], url: `https://github.com/${parts[0]}/${parts[1]}` };
}

async function githubJson(path: string) {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "KINGDOM-HOST-source-check" },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (response.status === 404) throw new Error("Repository not found or not public. Please use a public GitHub repository.");
  if (response.status === 403 || response.status === 429) throw new Error("GitHub inspection rate limit reached. Please wait and try again.");
  if (!response.ok) throw new Error("GitHub could not inspect this repository right now.");
  return response.json();
}

export async function inspectPublicGitHubRepository(input: string): Promise<SourceInspection> {
  const { owner, repository } = normalizePublicGitHubUrl(input);
  const repoData = await githubJson(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`);
  if (repoData.private !== false || repoData.archived === true || repoData.disabled === true) {
    throw new Error("Repository must be public, active, and not archived.");
  }
  const branch = typeof repoData.default_branch === "string" ? repoData.default_branch : "";
  if (!branch) throw new Error("Repository has no default branch.");
  const branchData = await githubJson(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/branches/${encodeURIComponent(branch)}`);
  const commitSha = typeof branchData.commit?.sha === "string" ? branchData.commit.sha : "";
  if (!/^[a-f0-9]{40}$/i.test(commitSha)) throw new Error("Could not pin the repository default branch to a commit.");
  const treeData = await githubJson(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/git/trees/${encodeURIComponent(commitSha)}?recursive=1`);
  if (treeData.truncated === true) {
    throw new Error("GitHub returned an incomplete repository file tree. Please try a smaller repository so its files can be checked reliably.");
  }
  const tree = Array.isArray(treeData.tree) ? treeData.tree : [];
  const rootFiles = tree.filter((entry: { path?: string; type?: string }) => entry.type === "blob" && typeof entry.path === "string" && !entry.path.includes("/")).map((entry: { path: string }) => entry.path).slice(0, 100);
  const fileCount = tree.filter((entry: { type?: string }) => entry.type === "blob").length;
  return {
    owner,
    repository,
    defaultBranch: branch,
    commitSha,
    fileCount,
    truncated: treeData.truncated === true,
    rootFiles,
    hasPackageJson: rootFiles.includes("package.json"),
    hasRequirements: rootFiles.includes("requirements.txt"),
    hasEntryPoint: ["index.js", "index.ts", "main.js", "main.ts", "bot.py", "app.py"].some((file) => rootFiles.includes(file)),
  };
}
