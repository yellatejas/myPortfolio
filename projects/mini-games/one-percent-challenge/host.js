// Nova gives written feedback. Diagram labels also work with screen readers.
function announce(title, message) {
  get("host-label").textContent = title;
  get("message").textContent = message;
}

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
