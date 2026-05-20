import { useEffect, useState } from "react";
import type { IntelligenceOutput, RequirementInput } from "./intelligence-engine";

export interface SavedProject {
  id: string;
  name: string;
  client: string;
  createdAt: string;
  input: RequirementInput;
  output: IntelligenceOutput;
}

const KEY = "sccc-projects";
const CURRENT = "sccc-current";
let memoryProjects: SavedProject[] = [];
let memoryCurrentId: string | null = null;

function read(): SavedProject[] {
  if (typeof window === "undefined") return memoryProjects;
  try {
    const projects = JSON.parse(localStorage.getItem(KEY) || "[]") as SavedProject[];
    memoryProjects = projects;
    return projects;
  } catch {
    return memoryProjects;
  }
}

function write(p: SavedProject[]) {
  memoryProjects = p;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Keep the in-memory copy so generation still works in restricted browsers.
  }
  window.dispatchEvent(new Event("sccc:projects"));
}

export function saveProject(p: SavedProject) {
  const all = read();
  const idx = all.findIndex((x) => x.id === p.id);
  if (idx >= 0) all[idx] = p;
  else all.unshift(p);
  write(all);
  memoryCurrentId = p.id;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CURRENT, p.id);
    } catch {
      // In-memory fallback remains active.
    }
    window.dispatchEvent(new Event("sccc:current"));
  }
}

export function deleteProject(id: string) {
  write(read().filter((p) => p.id !== id));
  if (memoryCurrentId === id) memoryCurrentId = null;
  if (typeof window !== "undefined" && getCurrentProjectId() === id) {
    try {
      localStorage.removeItem(CURRENT);
    } catch {
      // Ignore restricted storage.
    }
    window.dispatchEvent(new Event("sccc:current"));
  }
}

export function setCurrentProject(id: string) {
  memoryCurrentId = id;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CURRENT, id);
  } catch {
    // In-memory fallback remains active.
  }
  window.dispatchEvent(new Event("sccc:current"));
}

export function getCurrentProjectId(): string | null {
  if (typeof window === "undefined") return memoryCurrentId;
  try {
    memoryCurrentId = localStorage.getItem(CURRENT) || memoryCurrentId;
  } catch {
    // Use the in-memory fallback.
  }
  return memoryCurrentId;
}

export function useProjects() {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  useEffect(() => {
    setProjects(read());
    const handler = () => setProjects(read());
    window.addEventListener("sccc:projects", handler);
    return () => window.removeEventListener("sccc:projects", handler);
  }, []);
  return projects;
}

export function useCurrentProject(): SavedProject | null {
  const projects = useProjects();
  const [currentId, setCurrentId] = useState<string | null>(null);
  useEffect(() => {
    setCurrentId(getCurrentProjectId());
    const handler = () => setCurrentId(getCurrentProjectId());
    window.addEventListener("sccc:current", handler);
    return () => window.removeEventListener("sccc:current", handler);
  }, []);
  return projects.find((p) => p.id === currentId) || projects[0] || null;
}
