export function normalizeResumeFileName(name: string) {
  const decoded = Buffer.from(name, 'latin1').toString('utf8');
  const looksLikeMojibake = /[\u0080-\u009f]/.test(name);
  const restoresChinese = !/[\u4e00-\u9fff]/.test(name) && /[\u4e00-\u9fff]/.test(decoded);

  if (decoded !== name && !decoded.includes('\uFFFD') && (looksLikeMojibake || restoresChinese)) {
    return decoded;
  }

  return name;
}
