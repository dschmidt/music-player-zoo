new MutationObserver(() => {
  const input = document.querySelector('input[autocomplete="url"]');
  if (input && !input.dataset.zooPreset) {
    input.dataset.zooPreset = "1";
    input.value = `http://${location.host.replace(/^mist\./, "navidrome.")}`;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
}).observe(document.documentElement, { childList: true, subtree: true });
