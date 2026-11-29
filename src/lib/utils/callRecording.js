/** Audio + common phone/call recording containers (MPEG, 3GP, MOV, etc.). */
const RECORDING_EXT_MIME = {
  mp3: 'audio/mpeg',
  mp2: 'audio/mpeg',
  mpga: 'audio/mpeg',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
  mpe: 'video/mpeg',
  m1v: 'video/mpeg',
  m2v: 'video/mpeg',
  mpv: 'video/mpeg',
  m4a: 'audio/mp4',
  m4b: 'audio/mp4',
  m4v: 'video/x-m4v',
  aac: 'audio/aac',
  wav: 'audio/wav',
  wave: 'audio/wav',
  amr: 'audio/amr',
  '3gp': 'audio/3gpp',
  '3gpp': 'audio/3gpp',
  '3g2': 'video/3gpp2',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  ogv: 'video/ogg',
  flac: 'audio/flac',
  wma: 'audio/x-ms-wma',
  aiff: 'audio/aiff',
  aif: 'audio/aiff',
  caf: 'audio/x-caf',
  webm: 'audio/webm',
  weba: 'audio/webm',
  au: 'audio/basic',
  snd: 'audio/basic',
  mid: 'audio/midi',
  midi: 'audio/midi',
  gsm: 'audio/gsm',
  mp4: 'audio/mp4',
  mov: 'video/quicktime',
  qt: 'video/quicktime',
  mkv: 'video/x-matroska',
  avi: 'video/x-msvideo',
  ts: 'video/mp2t',
  m2ts: 'video/mp2t',
  mts: 'video/mp2t',
  wmv: 'video/x-ms-wmv',
  asf: 'video/x-ms-asf',
  flv: 'video/x-flv',
};

/** @deprecated use RECORDING_EXT_MIME — kept alias for older imports */
const AUDIO_EXT_MIME = RECORDING_EXT_MIME;

const RECORDING_EXT_LIST = Object.keys(RECORDING_EXT_MIME);

const RECORDING_VIDEO_MIMES = new Set([
  'video/3gpp',
  'video/3gpp2',
  'video/mp4',
  'video/mpeg',
  'video/mpg',
  'video/x-mpeg',
  'video/quicktime',
  'video/x-m4v',
  'video/x-matroska',
  'video/x-msvideo',
  'video/avi',
  'video/mp2t',
  'video/x-ms-wmv',
  'video/x-ms-asf',
  'video/ogg',
  'video/webm',
  'video/x-flv',
  'application/ogg',
  'application/mp4',
]);

export const CALL_RECORDING_ACCEPT = [
  'audio/*',
  'video/mpeg',
  'video/mp4',
  'video/3gpp',
  'video/3gpp2',
  'video/quicktime',
  'video/webm',
  'video/x-matroska',
  'video/x-msvideo',
  'application/ogg',
  ...RECORDING_EXT_LIST.map((ext) => `.${ext}`),
].join(',');

export function extensionFromName(value) {
  const match = String(value || '').toLowerCase().match(/\.([a-z0-9]+)(?:\?|#|$)/);
  return match ? match[1] : '';
}

export function resolveAudioMime(fileName, mimeType) {
  const mime = String(mimeType || '').toLowerCase().trim();
  if (mime.startsWith('audio/') && mime !== 'audio/unknown') return mime;
  if (RECORDING_VIDEO_MIMES.has(mime)) return mime;
  const ext = extensionFromName(fileName);
  if (ext && RECORDING_EXT_MIME[ext]) return RECORDING_EXT_MIME[ext];
  if (mime === 'application/ogg') return 'audio/ogg';
  return mime || '';
}

export function isAllowedRecordingFile(file) {
  if (!file) return false;
  const name = file.name || '';
  const type = String(file.type || '').toLowerCase();
  if (type.startsWith('audio/')) return true;
  if (RECORDING_VIDEO_MIMES.has(type)) return true;
  const ext = extensionFromName(name);
  if (RECORDING_EXT_MIME[ext]) return true;
  if (type === 'application/octet-stream' && RECORDING_EXT_MIME[ext]) return true;
  return false;
}

export function normalizeRecordingFile(file) {
  if (!file) return file;
  const mime = resolveAudioMime(file.name, file.type);
  if (!mime || mime === file.type) return file;
  return new File([file], file.name, { type: mime, lastModified: file.lastModified });
}

export function recordingMimeFromUrl(url) {
  return resolveAudioMime(url, '') || undefined;
}

export { RECORDING_EXT_MIME, AUDIO_EXT_MIME };
