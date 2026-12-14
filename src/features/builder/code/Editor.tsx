import "./monaco-setup";
import MonacoEditor, { DiffEditor } from "@monaco-editor/react";
import { usePreferences } from "@/hooks/use-preferences";
import { useEffect, useRef, useState } from "react";

/** Monaco wrapper. Lazy-loaded so the editor only downloads when the Code tab opens. */
export default function Editor({
  path,
  language,
  value,
  original,
  onChange,
  onSave,
}: {
  path: string;
  language: string;
  value: string;
  /** When set, show a side-by-side diff of `original` against `value` (read-only). */
  original?: string;
  onChange: (v: string) => void;
  onSave: () => void;
}) {
  const saveRef = useRef(onSave);
  saveRef.current = onSave;
  const theme = usePreferences((s) => s.theme);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), [theme]);

  const options = {
    minimap: { enabled: false },
    fontFamily: "JetBrains Mono, ui-monospace, monospace",
    fontSize: 13,
    scrollBeyondLastLine: false,
    automaticLayout: true,
    tabSize: 2,
    padding: { top: 12 },
  } as const;

  if (original !== undefined) {
    return (
      <DiffEditor
        original={original}
        modified={value}
        language={language}
        theme={dark ? "vs-dark" : "light"}
        options={{ ...options, readOnly: true, renderSideBySide: true }}
      />
    );
  }

  return (
    <MonacoEditor
      path={path}
      language={language}
      value={value}
      theme={dark ? "vs-dark" : "light"}
      options={options}
      onChange={(v) => onChange(v ?? "")}
      onMount={(editor, monaco) => {
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => saveRef.current());
      }}
    />
  );
}
