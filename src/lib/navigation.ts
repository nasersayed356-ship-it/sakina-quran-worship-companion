/**
 * Keep the in-app back action inside the application when no internal
 * navigation entry exists (for example, when a section is opened directly).
 */
export function navigateBackOrHome(
  canGoBack: boolean,
  goBack: () => void,
  goHome: () => void,
): void {
  if (canGoBack) goBack();
  else goHome();
}
