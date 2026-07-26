"use client";

import Editor from "@monaco-editor/react";
import Spinner from "@/components/Spinner";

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
    <section className="app-card fade-in w-full max-w-xl space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="code-language" className="app-label">
          Your solution
        </label>
        <select
          id="code-language"
          value={language}
          disabled={loading}
          onChange={(e) => onLanguageChange(e.target.value as CodeLanguage)}
          className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
        >
          <option value="javascript">JavaScript</option>
          <option value="python">Python</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-lg border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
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
        className="app-btn-primary"
      >
        {loading ? (
          <>
            <Spinner label="Evaluating" />
            Evaluating…
          </>
        ) : (
          "Submit Answer"
        )}
      </button>
    </section>
  );
}
