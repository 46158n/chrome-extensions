const statusEl = document.getElementById("status");
const emptyEl = document.getElementById("empty");
const listEl = document.getElementById("presetList");
const template = document.getElementById("presetTemplate");
const addForm = document.getElementById("addForm");
const labelInput = document.getElementById("label");
const wordsInput = document.getElementById("words");
const openOptionsButton = document.getElementById("openOptions");

function setStatus(message) {
  statusEl.textContent = message;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function insertIntoSearchBox(words) {
  const tab = await getActiveTab();
  if (!tab?.id) {
    setStatus("対象のタブが見つかりませんでした。");
    return;
  }

  try {
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (text) => {
        const box = document.querySelector('textarea[name="q"], input[name="q"]');
        if (!box) return false;

        const existing = box.value || "";
        const needsSpace = existing.length > 0 && !existing.endsWith(" ");
        box.value = existing + (needsSpace ? " " : "") + text;
        box.dispatchEvent(new Event("input", { bubbles: true }));
        box.focus();
        box.selectionStart = box.selectionEnd = box.value.length;
        return true;
      },
      args: [words]
    });

    if (!result) {
      setStatus("検索欄が見つかりませんでした。Googleの検索ページで開いてください。");
      return;
    }
    setStatus("検索欄に入力しました。");
  } catch {
    setStatus("入力できませんでした。");
  }
}

async function renderPresets() {
  const presets = await ExcludeWordsStorage.getPresets();

  listEl.textContent = "";
  emptyEl.hidden = presets.length > 0;

  for (const preset of presets) {
    const node = template.content.firstElementChild.cloneNode(true);
    const insertButton = node.querySelector(".preset-insert");
    const deleteButton = node.querySelector(".preset-delete");

    insertButton.textContent = preset.label ? `${preset.label}: ${preset.words}` : preset.words;
    insertButton.title = preset.words;
    insertButton.addEventListener("click", () => insertIntoSearchBox(preset.words));

    deleteButton.addEventListener("click", async () => {
      await ExcludeWordsStorage.removePreset(preset.id);
      setStatus("削除しました。");
      renderPresets();
    });

    listEl.append(node);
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
  renderPresets();
});

openOptionsButton.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes[ExcludeWordsStorage.STORE_KEY]) {
    renderPresets();
  }
});

renderPresets();
