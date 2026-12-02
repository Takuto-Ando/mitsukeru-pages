import { useEffect, useState } from "react";
import { assetPath } from "../content/artwork";
import { HighlightedFuri } from "../furigana/Furigana";
import "./album-saved-toast.css";

export function AlbumSavedToast() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2600);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div
      className="replica-album-toast"
      role="status"
      data-figma-node="733-4080"
    >
      <img
        src={assetPath("figma/entry/album-toast-face.svg")}
        alt=""
        width="37"
        height="35"
      />
      <HighlightedFuri
        text="写真をアルバムに保存したよ！"
        highlights={["アルバム"]}
      />
    </div>
  );
}
