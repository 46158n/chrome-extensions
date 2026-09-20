const addForm = document.getElementById("addForm");
const labelInput = document.getElementById("labelInput");
const wordsInput = document.getElementById("wordsInput");
const statusEl = document.getElementById("status");
const emptyEl = document.getElementById("empty");
const entriesEl = document.getElementById("entries");
const template = document.getElementById("entryTemplate");

function setStatus(message) {
  statusEl.textContent = message;
}

async function renderEntries() {
  const presets = await ExcludeWordsStorage.getPresets();

  entriesEl.textContent = "";
  emptyEl.hidden = presets.length > 0;

  for (const preset of presets) {
    const node = template.content.firstElementChild.cloneNode(true);
    const labelField = node.querySelector(".entry-label");
    const wordsField = node.querySelector(".entry-words");
    const removeButton = node.querySelector(".entry-remove");

    labelField.value = preset.label || "";
    wordsField.value = preset.words || "";

    const save = async () => {
      if (!wordsField.value.trim()) {
        wordsField.value = preset.words;
        setStatus("除外ワードは空にできません。");
        return;
      }
      await ExcludeWordsStorage.updatePreset(preset.id, labelField.value, wordsField.value);
      setStatus("保存しました。");
    };

    labelField.addEventListener("change", save);
    wordsField.addEventListener("change", save);

    for (const field of [labelField, wordsField]) {
      field.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          field.blur();
        }
      });
    }

    removeButton.addEventListener("click", async () => {
      await ExcludeWordsStorage.removePreset(preset.id);
      setStatus("削除しました。");
      renderEntries();
    });

    entriesEl.append(node);
  }
}

addForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!wordsInput.value.trim()) {
    setStatus("除外ワードを入力してください。");
    return;
  }

  await ExcludeWordsStorage.addPreset(labelInput.value, wordsInput.value);
  labelInput.value = "";
  wordsInput.value = "";
  setStatus("追加しました。");
  renderEntries();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes[ExcludeWordsStorage.STORE_KEY]) {
    renderEntries();
  }
});

renderEntries();
