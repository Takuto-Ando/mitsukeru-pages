import { ChevronRight, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { assetPath } from "../content/artwork";
import { FuriganaProvider } from "../furigana/Furigana";
import "./survey-request.css";

export default function SurveyRequestDialog({
  surveyUrl,
  onOpen,
  onDismiss,
}: {
  surveyUrl: string;
  onOpen: () => void;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mascotLoaded, setMascotLoaded] = useState(false);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <FuriganaProvider enabled={false}>
      <dialog
        className="survey-request-dialog"
        data-figma-node="878-2123"
        ref={dialog}
        aria-labelledby="survey-request-title"
        aria-describedby="survey-request-duration survey-request-note"
        onCancel={onDismiss}
      >
        <button
          type="button"
          className="survey-request-close"
          aria-label="閉じる"
          onClick={onDismiss}
        >
          <X aria-hidden="true" />
        </button>
        <div className="survey-request-copy">
          <h2 id="survey-request-title">
            <span>修了制作のアンケートに</span>
            <span>ご協力ください</span>
          </h2>
          <p id="survey-request-duration">（所要時間：最大3分）</p>
        </div>
        <img
          className="survey-request-pitsune"
          data-arrived={mascotLoaded || undefined}
          onLoad={() => setMascotLoaded(true)}
          src={assetPath("figma/entry/survey-pitsune.png")}
          alt=""
          width="157"
          height="213"
        />
        <a
          className="survey-request-action"
          href={surveyUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            onOpen();
            onDismiss();
          }}
          onAuxClick={(event) => {
            if (event.button === 1) onOpen();
          }}
        >
          <span>アンケートへ</span>
          <ChevronRight aria-hidden="true" />
        </a>
        <p id="survey-request-note">※別ページに遷移します。</p>
      </dialog>
    </FuriganaProvider>
  );
}
