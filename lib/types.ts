import type { TreeNode } from "@/lib/github";

export type ExplanationLevel = "beginner" | "interview";
export type ChatMessage = { role: "user" | "assistant"; content: string };

export type RepoContext = {
  owner: string;
  repo: string;
  branch: string;
  name: string;
  paths: string[];
  readme: string;
  url: string;
};

export type RepoAnalysis = {
  explanation: string;
  tree: TreeNode;
  langs: Record<string, number>;
  truncated: boolean;
  info: {
    name: string;
    description: string | null;
    stars: number;
    forks: number;
    url: string;
  };
  preview: {
    homepage: string | null;
    stackblitz: string;
    card: string;
  };
  context: RepoContext;
};
