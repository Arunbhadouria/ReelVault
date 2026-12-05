import { apiRequest } from "../../services/apiClient";
import type { NoteRecord } from "../../types/reel.types";

export async function fetchNotesForReel(
  reelId: string,
): Promise<NoteRecord[]> {
  const response = await apiRequest<{ notes: NoteRecord[] }>(
    `/reels/${reelId}/notes`,
  );
  return response.notes;
}

export async function addNoteToReel(
  reelId: string,
  content: string,
): Promise<NoteRecord> {
  const response = await apiRequest<{ note: NoteRecord }>(
    `/reels/${reelId}/notes`,
    {
      method: "POST",
      body: { content },
    },
  );
  return response.note;
}

export async function updateNote(
  noteId: string,
  content: string,
): Promise<NoteRecord> {
  const response = await apiRequest<{ note: NoteRecord }>(`/notes/${noteId}`, {
    method: "PATCH",
    body: { content },
  });
  return response.note;
}

export async function deleteNote(noteId: string): Promise<void> {
  await apiRequest<void>(`/notes/${noteId}`, {
    method: "DELETE",
  });
}
