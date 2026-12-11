export const demoMembers = ['さくら', 'かえで', 'あおい'];
export const progressKey = 'shinagawa-demo-posting-v1';

export function readProgress(storage) {
  try {
    const progress = JSON.parse(storage.getItem(progressKey));
    return progress && typeof progress === 'object' && !Array.isArray(progress) ? progress : {};
  } catch {
    return {};
  }
}

export function changeProgress(progress, number, nickname, at = new Date()) {
  const history = progress[number] ?? [];
  return {
    ...progress,
    [number]: [{ nickname, posted: !history[0]?.posted, at: at.toISOString() }, ...history],
  };
}
