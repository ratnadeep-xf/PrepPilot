"use client";

import Editor from "@monaco-editor/react";

export type CodeLanguage = "javascript" | "python";

type CodeEditorProps = {
  value: string;
  language: CodeLanguage;
  loading: boolean;
  onChange: (value: string) => void;
  onLanguageChange: (language: CodeLanguage) => void;
  onSubmit: () => void;
};

export default function CodeEditor({
  value,
  language,
  loading,
  onChange,
  onLanguageChange,
  onSubmit,
}: CodeEditorProps) {
  return (
    <section className="w-full max-w-xl space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor="code-language"
          className="text-sm font-medium text-zinc-800"
        >
          Your solution
        </label>
        <select
          id="code-language"
          value={language}
          disabled={loading}
          onChange={(e) => onLanguageChange(e.target.value as CodeLanguage)}
          className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-800 disabled:opacity-50"
        >
          <option value="javascript">JavaScript</option>
          <option value="python">Python</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-300">
        <Editor
          height="280px"
          language={language}
          value={value}
          theme="vs-light"
          onChange={(next) => onChange(next ?? "")}
          options={{
            readOnly: loading,
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            wordWrap: "on",
            automaticLayout: true,
            tabSize: 2,
          }}
        />
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={onSubmit}
        className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Evaluating..." : "Submit Answer"}
      </button>
    </section>
  );
}
