<script setup>
import { ref, onMounted } from "vue";

const API_URL = import.meta.env.VITE_API_URL;

// The list
const notes = ref([]);
const loading = ref(true);
const error = ref("");

// The form
const title = ref("");
const content = ref("");
const editingId = ref(null); // null = creating, a number = editing that note
const saving = ref(false);
const formError = ref("");

async function loadNotes() {
  error.value = "";
  try {
    const res = await fetch(`${API_URL}/api/notes`);
    if (!res.ok) throw new Error(`Server responded with ${res.status}`);
    notes.value = await res.json();
  } catch (err) {
    error.value = "Could not load notes. Is the backend running?";
    console.error(err);
  } finally {
    loading.value = false;
  }
}

function startEdit(note) {
  editingId.value = note.id;
  title.value = note.title;
  content.value = note.content;
  formError.value = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  editingId.value = null;
  title.value = "";
  content.value = "";
  formError.value = "";
}

async function saveNote() {
  if (title.value.trim() === "") {
    formError.value = "Please enter a title.";
    return;
  }

  saving.value = true;
  formError.value = "";

  const isEditing = editingId.value !== null;
  const url = isEditing
    ? `${API_URL}/api/notes/${editingId.value}`
    : `${API_URL}/api/notes`;

  try {
    const res = await fetch(url, {
      method: isEditing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.value, content: content.value }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Server responded with ${res.status}`);
    }
    resetForm();
    await loadNotes();
  } catch (err) {
    formError.value = err.message;
  } finally {
    saving.value = false;
  }
}

async function deleteNote(note) {
  if (!confirm(`Delete "${note.title}"? This cannot be undone.`)) return;

  try {
    const res = await fetch(`${API_URL}/api/notes/${note.id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(`Server responded with ${res.status}`);
    if (editingId.value === note.id) resetForm();
    await loadNotes();
  } catch (err) {
    alert("Could not delete the note. Please try again.");
    console.error(err);
  }
}

function formatDate(value) {
  // The database stores UTC time like "2026-12-07 22:28:35"
  const date = new Date(value.replace(" ", "T") + "Z");
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

onMounted(loadNotes);
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <main class="mx-auto max-w-3xl px-4 py-10">
      <header class="mb-8">
        <h1 class="text-3xl font-semibold tracking-tight">My notes</h1>
        <p class="mt-1 text-slate-500">Write, edit and organise your notes.</p>
      </header>

      <form
        @submit.prevent="saveNote"
        class="mb-10 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 class="mb-4 text-lg font-medium">
          {{ editingId ? "Edit note" : "New note" }}
        </h2>
        <input
          v-model="title"
          placeholder="Title"
          maxlength="200"
          class="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <textarea
          v-model="content"
          placeholder="Write your note..."
          rows="5"
          class="mb-3 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        ></textarea>
        <p v-if="formError" class="mb-3 text-sm text-red-600">{{ formError }}</p>
        <div class="flex gap-2">
          <button
            type="submit"
            :disabled="saving"
            class="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {{ saving ? "Saving..." : editingId ? "Save changes" : "Add note" }}
          </button>
          <button
            v-if="editingId"
            type="button"
            @click="resetForm"
            class="rounded-lg border border-slate-300 px-4 py-2 transition hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      </form>

      <p v-if="loading" class="text-slate-500">Loading notes...</p>
      <p v-else-if="error" class="rounded-lg bg-red-50 p-4 text-red-700">{{ error }}</p>
      <div
        v-else-if="notes.length === 0"
        class="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500"
      >
        No notes yet. Write your first one above.
      </div>

      <ul v-else class="grid gap-4 sm:grid-cols-2">
        <li
          v-for="note in notes"
          :key="note.id"
          class="flex flex-col rounded-xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          :class="editingId === note.id ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-slate-200'"
        >
          <h3 class="mb-2 break-words text-lg font-medium">{{ note.title }}</h3>
          <p class="mb-4 flex-1 whitespace-pre-wrap break-words text-slate-600">{{ note.content }}</p>
          <p class="mb-3 text-xs text-slate-400">Updated {{ formatDate(note.updated_at) }}</p>
          <div class="flex gap-2">
            <button
              @click="startEdit(note)"
              class="rounded-md px-3 py-1.5 text-sm text-indigo-600 transition hover:bg-indigo-50"
            >
              Edit
            </button>
            <button
              @click="deleteNote(note)"
              class="rounded-md px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        </li>
      </ul>
    </main>
  </div>
</template>