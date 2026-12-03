import type { ReplicaRecord } from "./replica/ReplicaGallery";
import "./styles/submission-recovery.css";

type RecoveryServices = Pick<
  typeof import("./replica/storage"),
  | "isSubmissionPhoto"
  | "loadReplicaRecord"
  | "loadReplicaRecords"
  | "loadReplicaSubmissionState"
  | "saveReplicaRecord"
> & Pick<typeof import("./future/share"), "flushShareQueue" | "replicaShareDestination">;

function storedPhoto(source?: string) {
  return source?.match(
    /^data:(image\/(?:jpeg|png));base64,((?:\/9j\/|iVBORw0KGgo)[A-Za-z0-9+/]*={0,2})$/,
  );
}

function canRecover(record: ReplicaRecord, isSubmissionPhoto: RecoveryServices["isSubmissionPhoto"]) {
  return !!(
    record.sketch && record.groupId && record.taskId && record.animalName &&
    !record.samplePhoto &&
    (isSubmissionPhoto(record.photoBlob) || storedPhoto(record.photo))
  );
}

function recoverPhoto(record: ReplicaRecord, isSubmissionPhoto: RecoveryServices["isSubmissionPhoto"]) {
  if (isSubmissionPhoto(record.photoBlob)) return record.photoBlob;
  const photo = storedPhoto(record.photo);
  if (!photo) return;
  const bytes = Uint8Array.from(atob(photo[2]), (byte) => byte.charCodeAt(0));
  return new Blob([bytes], { type: photo[1] });
}

async function recoverSubmission(id: string, services: RecoveryServices) {
  const record = await services.loadReplicaRecord(id);
  if (!record || !canRecover(record, services.isSubmissionPhoto))
    return "記録を読み込めませんでした。";
  const queue = services.replicaShareDestination();
  if (!queue) return "「せってい」で研究用の送信をオンにしてください。";
  const photoBlob = recoverPhoto(record, services.isSubmissionPhoto);
  if (!photoBlob) return "撮影写真を読み込めませんでした。";

  // A tap chooses one local pair and keeps its ID on every retry. The normal
  // automatic queue uses its existing consent and photograph eligibility rules.
  await services.saveReplicaRecord({ ...record, photoBlob }, queue, { resend: true });
  await services.flushShareQueue();
  return (await services.loadReplicaSubmissionState(id)) === "sent"
    ? "写真とスケッチを送信しました。"
    : "送信待ちに保存しました。通信できる状態でもう一度お試しください。";
}

const dateTime = new Intl.DateTimeFormat("ja-JP", {
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Tokyo",
});

export async function showRecovery(services: RecoveryServices) {
  document.documentElement.lang = "ja";
  const main = document.createElement("main");
  main.className = "submission-recovery";
  main.innerHTML = `<h1>保存した記録を送る</h1>
    <p>選んだ記録の写真とスケッチを研究用のGoogle Driveに送ります。</p>
    <p role="status">マイアルバムを確認しています…</p>
    <ul aria-label="送信できる記録"></ul>
    <a href="${import.meta.env.BASE_URL}">ズーケッチに戻る</a>`;
  document.getElementById("root")?.replaceChildren(main);
  const status = main.querySelector<HTMLElement>('[role="status"]')!;
  const list = main.querySelector("ul")!;
  try {
    const records = (await services.loadReplicaRecords())
      .filter((record) => canRecover(record, services.isSubmissionPhoto))
      .map(({ id, createdAt, animalName }) => ({ id, createdAt, animalName }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10);
    status.textContent = records.length
      ? "送る記録を選んでください。"
      : "このブラウザには、写真とスケッチがそろった記録が見つかりませんでした。";
    for (const { id, createdAt, animalName } of records) {
      const date = new Date(createdAt);
      const label = `${Number.isFinite(date.getTime()) ? dateTime.format(date) : createdAt} ${animalName}`;
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${label}を送る`;
      button.onclick = async () => {
        const buttons = list.querySelectorAll("button");
        buttons.forEach((element) => { element.disabled = true; });
        status.textContent = `${label}を送信しています…`;
        try {
          status.textContent = await recoverSubmission(id, services);
        } catch {
          status.textContent = "送信を開始できませんでした。もう一度お試しください。";
        } finally {
          buttons.forEach((element) => { element.disabled = false; });
        }
      };
      item.append(button);
      list.append(item);
    }
  } catch {
    status.textContent = "マイアルバムを読み込めませんでした。このページを開き直してください。";
  }
}
