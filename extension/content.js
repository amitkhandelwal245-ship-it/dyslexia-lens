let originalContent = "";
let originalText = "";

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "SIMPLIFY") {
    simplifyPage();
  }

  if (request.action === "RESTORE") {
    document.body.innerHTML = originalContent;
  }
});

async function simplifyPage() {
  // ✅ Save original content AND text BEFORE changing anything
  originalContent = document.body.innerHTML;
  originalText = document.body.innerText;

  // ✅ Now safe to change the page
  showLoading("⏳ Simplifying page, please wait...");

  let chunks = splitIntoChunks(originalText, 2000);
  let simplifiedParts = [];

  for (let i = 0; i < chunks.length; i++) {
    showLoading(`⏳ Simplifying part ${i + 1} of ${chunks.length}...`);

    let simplified = await getSimplifiedText(chunks[i]);
    simplifiedParts.push(simplified);
  }

  // ✅ Display all simplified parts together
  let fullContent = simplifiedParts.join("\n\n---\n\n");

  document.body.innerHTML = `
    <div style="padding:20px; max-width:800px; margin:auto; font-family:Arial;">
      <h2 style="color:#4CAF50;">✨ Simplified View</h2>
      <pre style="white-space:pre-wrap; font-family:Arial; font-size:18px; line-height:1.8;">${fullContent}</pre>
    </div>
  `;
}

// ✅ Helper to show loading message
function showLoading(message) {
  document.body.innerHTML = `
    <div style="padding:40px; font-size:20px; text-align:center; font-family:Arial;">
      ${message}
    </div>
  `;
}

// ✅ Split at sentence boundaries, also handles pages with no punctuation
function splitIntoChunks(text, chunkSize) {
  let sentences = text.match(/[^.!?\n]+[.!?\n]+/g) || [text];
  let chunks = [];
  let current = "";

  for (let sentence of sentences) {
    if ((current + sentence).length > chunkSize) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current += " " + sentence;
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

// ✅ Fetch with 15 second timeout
async function getSimplifiedText(text) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    let response = await fetch("http://localhost:5000/simplify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text: text }),
      signal: controller.signal
    });

    clearTimeout(timeout);

    let data = await response.json();
    return data.result;

  } catch (error) {
    if (error.name === "AbortError") return "⚠️ Request timed out for this section.";
    return "⚠️ Error simplifying this section.";
  }
}