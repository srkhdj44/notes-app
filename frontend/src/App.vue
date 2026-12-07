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

onMounted(loadNotes);
</script>

<template>
  <main>
    <h1>My notes</h1>

    <form @submit.prevent="saveNote">
      <h2>{{ editingId ? "Edit note" : "New note" }}</h2>
      <input v-model="title" placeholder="Title" maxlength="200" />
      <textarea v-model="content" placeholder="Write your note..." rows="5"></textarea>
      <p v-if="formError">{{ formError }}</p>
      <button type="submit" :disabled="saving">
        {{ saving ? "Saving..." : editingId ? "Save changes" : "Add note" }}
      </button>
      <button v-if="editingId" type="button" @click="resetForm">Cancel</button>
    </form>

    <p v-if="loading">Loading notes...</p>
    <p v-else-if="error">{{ error }}</p>
    <p v-else-if="notes.length === 0">No notes yet.</p>

    <ul v-else>
      <li v-for="note in notes" :key="note.id">
        <h3>{{ note.title }}</h3>
        <p>{{ note.content }}</p>
        <button @click="startEdit(note)">Edit</button>
        <button @click="deleteNote(note)">Delete</button>
      </li>
    </ul>
  </main>
</template>