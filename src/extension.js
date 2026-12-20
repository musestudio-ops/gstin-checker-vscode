// GSTIN Checker for VS Code — local format validation, no network calls.
// AI-built by Muse Studio (disclosed). Screening only, not tax advice.
"use strict";
const vscode = require("vscode");

const CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const STATES = {"01":"Jammu and Kashmir","02":"Himachal Pradesh","03":"Punjab","04":"Chandigarh","05":"Uttarakhand","06":"Haryana","07":"Delhi","08":"Rajasthan","09":"Uttar Pradesh","10":"Bihar","11":"Sikkim","12":"Arunachal Pradesh","13":"Nagaland","14":"Manipur","15":"Mizoram","16":"Tripura","17":"Meghalaya","18":"Assam","19":"West Bengal","20":"Jharkhand","21":"Odisha","22":"Chhattisgarh","23":"Madhya Pradesh","24":"Gujarat","25":"Daman and Diu","26":"Dadra and Nagar Haveli and Daman and Diu","27":"Maharashtra","28":"Andhra Pradesh (old)","29":"Karnataka","30":"Goa","31":"Lakshadweep","32":"Kerala","33":"Tamil Nadu","34":"Puducherry","35":"Andaman and Nicobar Islands","36":"Telangana","37":"Andhra Pradesh","38":"Ladakh","97":"Other Territory","99":"Centre Jurisdiction"};
const HOLDERS = {P:"Individual",C:"Company",H:"Hindu Undivided Family",F:"Firm",A:"Association of Persons",T:"Trust",B:"Body of Individuals",L:"Local Authority",J:"Artificial Juridical Person",G:"Government"};

function checksum(first14) {
  let factor = 1, sum = 0;
  for (const ch of first14) {
    const code = CHARSET.indexOf(ch);
    if (code < 0) return null;
    const add = factor * code;
    factor = factor === 2 ? 1 : 2;
    sum += Math.floor(add / 36) + (add % 36);
  }
  return CHARSET[(36 - (sum % 36)) % 36];
}

function describe(raw) {
  const v = String(raw || "").trim().toUpperCase().replace(/[\s-]/g, "");
  if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v) && v.length === 15) {
    const state = STATES[v.slice(0, 2)];
    if (!state) return { ok: false, text: "Invalid GSTIN: unknown state code " + v.slice(0, 2) };
    const exp = checksum(v.slice(0, 14));
    if (exp !== v[14]) return { ok: false, text: "Invalid GSTIN: checksum mismatch (expected " + exp + ")" };
    return { ok: true, text: "Valid GSTIN format — " + state + ", PAN " + v.slice(2, 12) + " (" + (HOLDERS[v[5]] || "unknown holder") + "). Registry status needs an official lookup." };
  }
  if (/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v)) {
    if (!HOLDERS[v[3]]) return { ok: false, text: "Invalid PAN: unrecognised holder-type code" };
    return { ok: true, text: "Valid PAN format — holder type: " + HOLDERS[v[3]] };
  }
  if (/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v)) {
    return { ok: true, text: "Valid IFSC format — bank " + v.slice(0, 4) + ", branch " + v.slice(5) };
  }
  return { ok: false, text: "Not a recognised GSTIN (15), PAN (10) or IFSC (11) format" };
}

function report(raw) {
  const r = describe(raw);
  if (r.ok) vscode.window.showInformationMessage(r.text);
  else vscode.window.showWarningMessage(r.text);
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("gstinChecker.checkSelection", () => {
      const editor = vscode.window.activeTextEditor;
      const text = editor ? editor.document.getText(editor.selection) : "";
      if (!text.trim()) { vscode.window.showWarningMessage("Select a GSTIN, PAN or IFSC first."); return; }
      report(text);
    }),
    vscode.commands.registerCommand("gstinChecker.checkInput", async () => {
      const value = await vscode.window.showInputBox({ prompt: "Enter a GSTIN, PAN or IFSC to check" });
      if (value) report(value);
    })
  );
}
function deactivate() {}
module.exports = { activate, deactivate, describe };
