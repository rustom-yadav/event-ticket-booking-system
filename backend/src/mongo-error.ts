export function isDuplicateKey(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  if ('code' in error && error.code === 11000) {
    return true;
  }
  if ('cause' in error) {
    return isDuplicateKey(error.cause);
  }
  return false;
}
