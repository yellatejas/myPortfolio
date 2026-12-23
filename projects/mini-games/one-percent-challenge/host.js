// The diagram and Nova use the same names for shapes and directions.
const symbols = {
  "●": "circle", "◆": "diamond", "▲": "triangle", "■": "square", "★": "star",
  "↑": "up", "↓": "down", "←": "left", "→": "right", "↘": "down right", "↖": "up left"
};

function describeDiagram(diagram) {
  if (!diagram) return "";
  const rows = diagram.split("/");
  if (/^[□▣/]+$/.test(diagram)) {
    let description = "A " + rows.length + " by " + rows[0].length + " grid.";
    const markedRow = rows.findIndex(row => row.includes("▣"));
    if (markedRow !== -1) {
      const column = rows[markedRow].indexOf("▣") + 1;
      description += " The marked cell is in row " + (markedRow + 1) + ", column " + column + ".";
    }
    return description;
  }

  const math = { "×": "times", "+": "plus", "=": "equals", ":": "and", "│": "centre bar" };
  return rows.map(row => {
    // Read the digits separately when each row is one string of digits.
    if (/^\d+$/.test(row)) return [...row].join(", ");
    const words = row.trim().split(/\s+/).map(token => {
      if (token.includes("_")) return [...token].join(", ").replaceAll("_", "blank");
      if (token === "→" && /\d/.test(row)) return "gives";
      if (token === "00") return "zero zero";
      return symbols[token] || math[token] || token.replaceAll("?", " blank ").trim();
    });
    // Let equations flow as phrases, but leave pauses in number sequences.
    return words.join(/[+=×:]|\d →/.test(row) ? " " : ", ");
  }).join(". Next row. ") + ".";
}

function questionScript(puzzle, roundNumber) {
  const question = puzzle.question
    .replace(/_+/g, "blank")
    .replaceAll("°", " degrees")
    .replaceAll("=", "equals")
    .replaceAll("–", " and ");
  return ("Round " + roundNumber + ". " + question + " " + describeDiagram(puzzle.diagram)).trim();
}

// Voice names vary by device. Prefer a natural British male voice, then another
// English voice. The browser can also choose its own en-GB voice while loading.
function chooseVoice(voices) {
  const english = voices.filter(voice => /^en([-_]|$)/i.test(voice.lang));
  const british = english.filter(voice => /^en[-_]GB/i.test(voice.lang));
  const male = british.filter(voice =>
    /\b(Daniel|Oliver|Arthur|George|Ryan|Thomas|Brian|Reed|Eddy|Male)\b/i.test(voice.name));
  return male.find(v => /natural|premium|enhanced/i.test(v.name))
    || male.find(v => /\bDaniel\b/i.test(v.name))
    || male.find(v => v.localService)
    || male[0]
    || british[0]
    || english.find(v => v.localService)
    || english[0];
}

let activeSpeech = null;
let speechGuard;
// Some browsers load the list asynchronously on the first request. Give them
// a head start while the player is still looking at the main menu.
window.speechSynthesis?.getVoices();

function silenceHost() {
  clearTimeout(speechGuard);
  if (!activeSpeech) return;
  // A cancelled utterance may send a late end event after a restart or pause.
  activeSpeech.onstart = activeSpeech.onend = activeSpeech.onerror = null;
  activeSpeech = null;
  window.speechSynthesis.cancel();
}

function speak(text, onEnd, onUnavailable) {
  silenceHost();
  const synth = window.speechSynthesis;
  if (!soundOn || !synth || !window.SpeechSynthesisUtterance || document.hidden) {
    onUnavailable?.();
    return;
  }
  try {
    const speech = new SpeechSynthesisUtterance(text);
    const voice = chooseVoice(synth.getVoices().filter(v => v.localService || navigator.onLine));
    if (voice) speech.voice = voice;
    speech.lang = voice?.lang || "en-GB";
    speech.rate = .95;
    speech.pitch = .94;
    activeSpeech = speech;

    function finish(callback) {
      if (activeSpeech !== speech) return;
      clearTimeout(speechGuard);
      activeSpeech = null;
      callback?.();
    }
    speech.onend = () => finish(onEnd);
    speech.onerror = () => finish(onUnavailable);

    // Some browsers accept speak() but never send an event. Cancel a stalled
    // voice before falling back so it can't start over the answering music.
    function stalled() {
      if (activeSpeech !== speech) return;
      silenceHost();
      onUnavailable?.();
    }
    speechGuard = setTimeout(stalled, 5000);
    speech.onstart = () => {
      if (activeSpeech !== speech) return;
      clearTimeout(speechGuard);
      speechGuard = setTimeout(stalled, Math.max(30000, text.length * 250));
    };
    synth.speak(speech);
  } catch {
    silenceHost();
    onUnavailable?.();
  }
}
