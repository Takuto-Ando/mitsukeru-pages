import { useEffect, useId, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import type { Language } from "./language";
import { useUiLanguage } from "./UiLanguage";
import "./language-dialog.css";

const languages: readonly [Language, string][] = [
  ["ja", "日本語"],
  ["en", "English"],
  ["zh-Hans", "简体中文"],
];

export default function LanguageDialog({ onClose }: { onClose: () => void }) {
  const { language, setLanguage } = useUiLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const selecting = useRef(false);
  const title = useId();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  async function select(next: Language) {
    if (selecting.current) return;
    selecting.current = true;
    setLoading(true);
    setFailed(false);
    try {
      await setLanguage?.(next);
      close();
    } catch {
      setFailed(true);
    } finally {
      selecting.current = false;
      setLoading(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="language-dialog"
      aria-labelledby={title}
      aria-busy={loading}
      onCancel={(event) => {
        event.preventDefault();
        if (!selecting.current) close();
      }}
    >
      <header>
        <h2 id={title}>言語を選ぶ</h2>
        <button
          type="button"
          aria-label="閉じる"
          onClick={close}
          disabled={loading}
        >
          <X size={22} aria-hidden="true" />
        </button>
      </header>
      <div className="language-options">
        {languages.map(([code, label]) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={code === language}
            disabled={loading}
            onClick={() => void select(code)}
          >
            {label}
            {code === language && <Check size={18} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert">言語を読み込めませんでした。もう一度お試しください。</p>
      )}
    </dialog>
  );
}
