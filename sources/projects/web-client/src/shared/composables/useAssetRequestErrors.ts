import { DomainError } from 'src/domain/domain-error';
import type { StatusMessageType } from 'src/shared/models/statusMessage';

/**
 * Shows failed asset requests in the page status banner.
 *
 * @param translate Page translation function; it must resolve `errorSourceFileLoad`
 * and the `errorAssetRequest*` keys.
 */
export function useAssetRequestErrors(
  translate: (key: string, parameters?: Record<string, unknown>) => string,
  setStatus: (type: StatusMessageType, text: string) => void
) {
  /** A timeout or cancellation names the asset path. */
  const showAssetRequestError = (error: unknown) => {
    if (error instanceof DomainError) {
      setStatus('error', translate(error.key, { path: String(error.args[0] ?? '') }));
      return;
    }
    console.error('Asset request failed:', error);
    setStatus('error', translate('errorSourceFileLoad'));
  };

  return { showAssetRequestError };
}
