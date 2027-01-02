export type Collaborator = { name: string; color: string };

export type DocumentSummary = {
  id: string;
  title: string;
  updatedAt: string; // ISO date
  collaborators: Collaborator[];
};

export type DocsOutletContext = {
  documents: DocumentSummary[];
  createDocument: () => Promise<string>;
};

const people = {
  nandani: { name: "Nandani", color: "#2563eb" },
  irfan: { name: "Irfan", color: "#16a34a" },
  gopika: { name: "Gopika", color: "#db2777" },
  snigdha: { name: "Snigdha", color: "#ea580c" },
};

export const currentUser = people.nandani;

export const initialDocuments: DocumentSummary[] = [
  {
    id: "doc-1",
    title: "Project Proposal",
    updatedAt: "2026-12-15T10:30:00Z",
    collaborators: [people.irfan, people.nandani, people.gopika, people.snigdha],
  },
  {
    id: "doc-2",
    title: "Meeting Notes",
    updatedAt: "2026-12-14T16:10:00Z",
    collaborators: [people.irfan, people.nandani],
  },
  {
    id: "doc-3",
    title: "Design",
    updatedAt: "2026-12-13T09:00:00Z",
    collaborators: [people.irfan, people.snigdha],
  },
  {
    id: "doc-4",
    title: "Sprint Plan",
    updatedAt: "2026-12-12T12:45:00Z",
    collaborators: [people.gopika],
  },
  {
    id: "doc-5",
    title: "Release Checklist",
    updatedAt: "2026-12-10T08:20:00Z",
    collaborators: [people.nandani, people.gopika, people.snigdha],
  },
  {
    id: "doc-6",
    title: "Research Notes",
    updatedAt: "2026-12-09T14:00:00Z",
    collaborators: [people.nandani],
  },
];