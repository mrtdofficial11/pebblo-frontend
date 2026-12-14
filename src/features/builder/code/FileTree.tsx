import { useMemo, useState } from "react";
import { Braces, ChevronRight, FileCode2, FileText, Folder, FolderOpen, MoreHorizontal, Search, Settings2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/menus";
import { cn } from "@/lib/utils";
import { FileEditingMarker } from "../presence";
import type { FileNode } from "@/types";
import { useStrings } from "@/i18n";

interface TreeNode {
  name: string;
  path: string;
  children?: TreeNode[];
}

function buildTree(files: FileNode[], folders: string[]): TreeNode[] {
  const root: TreeNode = { name: "", path: "", children: [] };
  const ensureDir = (parts: string[]) => {
    let node = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join("/");
      let next = node.children!.find((c) => c.path === path && c.children);
      if (!next) {
        next = { name: part, path, children: [] };
        node.children!.push(next);
      }
      node = next;
    });
    return node;
  };
  folders.forEach((f) => ensureDir(f.split("/")));
  for (const f of files) {
    const parts = f.path.split("/");
    ensureDir(parts.slice(0, -1)).children!.push({ name: parts.at(-1)!, path: f.path });
  }
  const sort = (n: TreeNode) => {
    n.children?.sort((a, b) => (!!b.children === !!a.children ? a.name.localeCompare(b.name) : b.children ? 1 : -1));
    n.children?.forEach(sort);
  };
  sort(root);
  return root.children!;
}

export function fileIcon(path: string) {
  if (path.endsWith(".json")) return Braces;
  if (path.endsWith(".md") || path.endsWith(".txt") || path.endsWith(".sql")) return FileText;
  if (path.includes(".env")) return Settings2;
  return FileCode2;
}

export type TreeAction = "new-file" | "new-folder" | "rename" | "delete";

export function FileTree({
  files,
  folders,
  active,
  changed,
  onOpen,
  onAction,
}: {
  files: FileNode[];
  folders: string[];
  active?: string;
  changed: Set<string>;
  onOpen: (path: string) => void;
  onAction: (action: TreeAction, path: string, isDir: boolean) => void;
}) {
  const tr = useStrings().builderTabs.tree;
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const q = query.trim().toLowerCase();
  const tree = useMemo(() => buildTree(q ? files.filter((f) => f.path.toLowerCase().includes(q)) : files, q ? [] : folders), [files, folders, q]);

  const toggle = (path: string) =>
    setClosed((s) => {
      const n = new Set(s);
      n.has(path) ? n.delete(path) : n.add(path);
      return n;
    });

  const render = (nodes: TreeNode[], depth: number) =>
    nodes.map((n) => {
      const isDir = !!n.children;
      const open = !closed.has(n.path) || !!q;
      const Icon = isDir ? (open ? FolderOpen : Folder) : fileIcon(n.path);
      return (
        <li key={n.path} role="treeitem" aria-expanded={isDir ? open : undefined} aria-selected={active === n.path}>
          <div className={cn("group flex h-8 items-center gap-1 rounded-[6px] pr-1 text-sm", active === n.path ? "bg-primary/10 text-primary" : "hover:bg-muted")} style={{ paddingLeft: 6 + depth * 12 }}>
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
              onClick={() => (isDir ? toggle(n.path) : onOpen(n.path))}
              onContextMenu={(e) => e.preventDefault()}
            >
              {isDir ? <ChevronRight className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-90")} aria-hidden /> : <span className="w-3.5 shrink-0" />}
              <Icon className={cn("size-4 shrink-0", isDir ? "text-primary/80" : "text-muted-foreground")} aria-hidden />
              <span className="truncate">{n.name}</span>
              {changed.has(n.path) && <span className="ml-auto mr-1 size-1.5 shrink-0 rounded-full bg-accent" aria-label={tr.changed} />}
              {!isDir && <FileEditingMarker path={n.path} />}
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex size-6 items-center justify-center rounded-[4px] opacity-0 hover:bg-background focus:opacity-100 group-hover:opacity-100" aria-label={tr.actionsFor(n.name)}>
                <MoreHorizontal className="size-3.5" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {isDir && <DropdownMenuItem onSelect={() => onAction("new-file", n.path, true)}>{tr.newFile}</DropdownMenuItem>}
                {isDir && <DropdownMenuItem onSelect={() => onAction("new-folder", n.path, true)}>{tr.newFolder}</DropdownMenuItem>}
                <DropdownMenuItem onSelect={() => onAction("rename", n.path, isDir)}>{tr.rename}</DropdownMenuItem>
                <DropdownMenuItem destructive onSelect={() => onAction("delete", n.path, isDir)}>
                  {tr.delete}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {isDir && open && <ul role="group">{render(n.children!, depth + 1)}</ul>}
        </li>
      );
    });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative p-2">
        <Search className="absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label htmlFor="file-search" className="sr-only">
          {tr.search}
        </label>
        <input id="file-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr.search} className="h-8 w-full rounded-input border bg-background pl-7 pr-2 text-xs" />
      </div>
      <ul role="tree" aria-label={tr.files} className="min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        {tree.length ? render(tree, 0) : <li className="px-3 py-4 text-xs text-muted-foreground">{tr.noMatch}</li>}
      </ul>
    </div>
  );
}
