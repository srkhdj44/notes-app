<script setup>
import { ref, computed, onMounted, nextTick } from "vue";

const API_URL = import.meta.env.VITE_API_URL;

const COLORS = [
  { name: "yellow", cls: "bg-[#fec971]" },
  { name: "orange", cls: "bg-[#fe9b72]" },
  { name: "purple", cls: "bg-[#b693fd]" },
  { name: "cyan", cls: "bg-[#00d4fe]" },
  { name: "lime", cls: "bg-[#e4ee91]" },
];

function colorClass(name) {
  return (COLORS.find((c) => c.name === name) ?? COLORS[0]).cls;
}

// The list
const notes = ref([]);
const loading = ref(true);
const error = ref("");

// The note being created or edited: null, or { id, title, content, color }.
// id is null for a new note.
const editing = ref(null);
const saving = ref(false);
const formError = ref("");
const dotsOpen = ref(false);

let titleEl = null;
function setTitleEl(el) {
  if (el) titleEl = el;
}

// Search by title or content, ignoring upper/lower case
const search = ref("");

const filteredNotes = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return notes.value;
  return notes.value.filter(
    (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
  );
});

// A new note's editor appears first, before the saved notes
const cards = computed(() =>
  editing.value && editing.value.id === null
    ? [{ id: "new" }, ...filteredNotes.value]
    : filteredNotes.value
);

function isBeingEdited(item) {
  if (!editing.value) return false;
  return item.id === "new" ? editing.value.id === null : editing.value.id === item.id;
}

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

async function openEditor(draft) {
  editing.value = draft;
  formError.value = "";
  dotsOpen.value = false;
  await nextTick();
  titleEl?.focus();
}

function startNew(color) {
  openEditor({ id: null, title: "", content: "", color });
}

function startEdit(note) {
  openEditor({ id: note.id, title: note.title, content: note.content, color: note.color });
}

function cancelEdit() {
  editing.value = null;
  formError.value = "";
}

async function saveNote() {
  const draft = editing.value;
  if (draft.title.trim() === "") {
    formError.value = "Please enter a title.";
    return;
  }

  saving.value = true;
  formError.value = "";

  const isEditing = draft.id !== null;
  const url = isEditing ? `${API_URL}/api/notes/${draft.id}` : `${API_URL}/api/notes`;

  try {
    const res = await fetch(url, {
      method: isEditing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: draft.title, content: draft.content, color: draft.color }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Server responded with ${res.status}`);
    }
    editing.value = null;
    await loadNotes();
    showToast(isEditing ? "Note updated" : "Note saved");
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
    if (editing.value?.id === note.id) editing.value = null;
    await loadNotes();
    showToast("Note deleted");
  } catch (err) {
    alert("Could not delete the note. Please try again.");
    console.error(err);
  }
}

async function togglePin(note) {
  const pinned = !note.pinned;
  try {
    const res = await fetch(`${API_URL}/api/notes/${note.id}/pin`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned }),
    });
    if (!res.ok) throw new Error(`Server responded with ${res.status}`);
    await loadNotes();
    showToast(pinned ? "Note pinned" : "Note unpinned");
  } catch (err) {
    alert("Could not update the pin. Please try again.");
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

// A short message at the bottom of the screen after an action
const toast = ref("");
let toastTimer = null;

function showToast(message) {
  toast.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.value = ""), 2500);
}
onMounted(loadNotes);
</script>

<template>
  <div class="min-h-screen bg-slate-100 text-slate-800 sm:py-6">
    <div
      class="mx-auto flex min-h-screen max-w-6xl bg-white sm:min-h-[calc(100vh-3rem)] sm:rounded-3xl sm:shadow-sm"
    >
      <!-- Sidebar: tablet and desktop -->
       <aside class="hidden w-24 shrink-0 flex-col items-center border-r border-slate-100 py-10 sm:flex">
        <div class="mb-8 flex h-10 items-center" title="Notes">
          <svg viewBox="0 0 40 40" class="h-10 w-10" role="img" aria-label="Notes app">
            <rect x="6" y="7" width="24" height="29" rx="5" fill="#fec971" />
            <path d="M12 4v6M18 4v6M24 4v6" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round" />
            <path d="M11 17h14M11 22h14M11 27h8" stroke="#0f172a" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round" />
            <path d="M35.5 14.5 24 30l-4.5 1.5 1.3-4.6L32.2 11.5a2.2 2.2 0 0 1 3.3 3Z" fill="#0f172a" />
          </svg>
        </div>
        <button
          @click="dotsOpen = !dotsOpen"
          :aria-label="dotsOpen ? 'Close colour menu' : 'New note'"
          :aria-expanded="dotsOpen"
          class="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-700"
        >
          <span
            class="text-2xl leading-none transition-transform duration-300"
            :class="dotsOpen ? 'rotate-45' : ''"
          >+</span>
        </button>
        <div class="mt-6 flex flex-col items-center gap-4">
          <button
            v-for="(c, i) in COLORS"
            :key="c.name"
            @click="startNew(c.name)"
            :aria-label="`New ${c.name} note`"
            :tabindex="dotsOpen ? 0 : -1"
            class="h-5 w-5 rounded-full transition-all duration-300 hover:scale-125"
            :class="[
              c.cls,
              dotsOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 scale-50 opacity-0',
            ]"
            :style="{ transitionDelay: dotsOpen ? `${i * 40}ms` : '0ms' }"
          ></button>
        </div>
      </aside>

      <main class="flex-1 px-5 py-6 sm:px-10 sm:py-10">
              <div class="relative mb-8 max-w-md">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            v-model="search"
            type="search"
            placeholder="Search notes"
            aria-label="Search notes"
            class="w-full rounded-full bg-slate-100 py-2.5 pl-11 pr-4 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>
        <h1 class="mb-6 text-4xl font-bold tracking-tight sm:mb-10 sm:text-5xl">Notes</h1>

        <!-- Phone: colour dots in a row -->
        <div class="mb-6 flex items-center gap-3 sm:hidden">
          <span class="text-sm text-slate-500">New:</span>
          <button
            v-for="c in COLORS"
            :key="c.name"
            @click="startNew(c.name)"
            :aria-label="`New ${c.name} note`"
            class="h-7 w-7 rounded-full"
            :class="c.cls"
          ></button>
        </div>

        <p v-if="loading" class="text-slate-500">Loading notes...</p>
        <p v-else-if="error" class="rounded-xl bg-red-50 p-4 text-red-700">{{ error }}</p>
        <p
          v-else-if="cards.length === 0"
          class="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center text-slate-500"
        >
        {{ search.trim() ? `No notes match "${search.trim()}".` : "No notes yet. Click + and pick a colour." }}
        </p>

        <ul v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <template v-for="item in cards" :key="item.id">
            <!-- Editor card: a new note, or the note being edited -->
            <li
              v-if="isBeingEdited(item)"
              class="flex min-h-56 flex-col rounded-3xl p-5 ring-4 ring-slate-900"
              :class="colorClass(editing.color)"
            >
              <form
                @submit.prevent="saveNote"
                @keydown.ctrl.enter.prevent="saveNote"
                @keydown.meta.enter.prevent="saveNote"
                @keydown.esc="cancelEdit"
                class="flex flex-1 flex-col"
              >
                <input
                  :ref="setTitleEl"
                  v-model="editing.title"
                  placeholder="Title"
                  maxlength="200"
                  class="mb-2 w-full bg-transparent text-lg font-semibold placeholder-slate-700/60 focus:outline-none"
                />
                <textarea
                  v-model="editing.content"
                  rows="4"
                  placeholder="Write your note..."
                  class="mb-3 w-full flex-1 resize-none bg-transparent text-sm leading-relaxed placeholder-slate-700/60 focus:outline-none"
                ></textarea>
                <p class="mb-2 hidden text-xs text-slate-700/70 sm:block">Ctrl + Enter to save · Esc to cancel</p>
                <p v-if="formError" class="mb-2 text-sm font-medium text-red-800">{{ formError }}</p>
                <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-3">
                  <div class="flex gap-1.5">
                    <button
                      v-for="c in COLORS"
                      :key="c.name"
                      type="button"
                      @click="editing.color = c.name"
                      :aria-label="`Make it ${c.name}`"
                      class="h-5 w-5 rounded-full border-2"
                      :class="[c.cls, editing.color === c.name ? 'border-slate-900' : 'border-white']"
                    ></button>
                  </div>
                  <div class="ml-auto flex gap-2">
                    <button
                      type="button"
                      @click="cancelEdit"
                      class="rounded-full px-3 py-1.5 text-sm font-medium hover:bg-black/10"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      :disabled="saving"
                      class="rounded-full bg-slate-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
                    >
                      {{ saving ? "Saving..." : "Save" }}
                    </button>
                  </div>
                </div>
              </form>
            </li>

            <!-- Normal note card -->
            <li
              v-else
              class="flex min-h-56 flex-col rounded-3xl p-5 transition hover:-translate-y-1 hover:shadow-md"
              :class="colorClass(item.color)"
            >
              <div class="mb-2 flex items-start justify-between gap-2">
                <h3 class="break-words text-lg font-semibold leading-snug">{{ item.title }}</h3>
                <button
                  @click="togglePin(item)"
                  :aria-label="item.pinned ? 'Unpin note' : 'Pin note'"
                  :aria-pressed="!!item.pinned"
                  :title="item.pinned ? 'Unpin' : 'Pin to top'"
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition"
                  :class="item.pinned ? 'bg-slate-900 text-[#fec971]' : 'text-slate-900/40 hover:bg-black/10 hover:text-slate-900'"
                >
                  <svg
                    viewBox="0 0 24 24"
                    class="h-4 w-4"
                    :fill="item.pinned ? 'currentColor' : 'none'"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linejoin="round"
                  >
                    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z" />
                  </svg>
                </button>
              </div>
              <p class="mb-4 flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{{ item.content }}</p>
              <div class="flex items-center justify-between">
                <span class="text-xs text-slate-700">{{ formatDate(item.updated_at) }}</span>
                <div class="flex gap-1.5">
                  <button
                    @click="startEdit(item)"
                    aria-label="Edit note"
                    title="Edit"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white hover:bg-slate-700"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                  <button
                    @click="deleteNote(item)"
                    aria-label="Delete note"
                    title="Delete"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 text-red-700 hover:bg-white"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4">
                      <path d="M3 6h18" />
                      <path d="M8 6V4h8v2" />
                      <path d="M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                </div>
              </div>
            </li>
          </template>
        </ul>
      </main>
        </div>

    <Transition
      enter-from-class="translate-y-4 opacity-0"
      enter-active-class="transition duration-300"
      leave-active-class="transition duration-300"
      leave-to-class="translate-y-4 opacity-0"
    >
      <div
        v-if="toast"
        role="status"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg"
      >
        {{ toast }}
      </div>
    </Transition>
  </div>
</template>