export function initRfqForm() {
  const $ = (s) => document.querySelector(s);
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const out = $("#result"),
      file = $("#file").files[0];
    out.hidden = false;
    out.value =
      [...new FormData(e.target)].map(([k, v]) => `${k}: ${v}`).join("\n") +
      (file ? `\nDrawing to attach: ${file.name}` : "");
    out.select();
    $("#note").textContent =
      "Not sent yet. Copy this text into an email and attach your drawing.";
  };
}
