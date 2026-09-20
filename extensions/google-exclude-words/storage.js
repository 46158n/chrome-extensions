(function () {
  const STORE_KEY = "googleExcludeWords.presets";

  function generateId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  async function getPresets() {
    const result = await chrome.storage.local.get(STORE_KEY);
    return result[STORE_KEY] || [];
  }

  async function setPresets(presets) {
    await chrome.storage.local.set({ [STORE_KEY]: presets });
  }

  async function addPreset(label, words) {
    const trimmedWords = words.trim();
    if (!trimmedWords) {
      throw new Error("Words are required");
    }

    const presets = await getPresets();
    const now = new Date().toISOString();
    const preset = {
      id: generateId(),
      label: label.trim(),
      words: trimmedWords,
      createdAt: now,
      updatedAt: now
    };
    presets.push(preset);
    await setPresets(presets);
    return preset;
  }

  async function updatePreset(id, label, words) {
    const trimmedWords = words.trim();
    if (!trimmedWords) {
      throw new Error("Words are required");
    }

    const presets = await getPresets();
    const preset = presets.find((p) => p.id === id);
    if (!preset) return null;

    preset.label = label.trim();
    preset.words = trimmedWords;
    preset.updatedAt = new Date().toISOString();
    await setPresets(presets);
    return preset;
  }

  async function removePreset(id) {
    const presets = await getPresets();
    await setPresets(presets.filter((p) => p.id !== id));
  }

  self.ExcludeWordsStorage = {
    STORE_KEY,
    getPresets,
    addPreset,
    updatePreset,
    removePreset
  };
})();
