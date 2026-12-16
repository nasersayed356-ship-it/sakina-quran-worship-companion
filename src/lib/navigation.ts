/**
 * Keep the in-app back action inside SAKINA when a section is opened directly
 * and the browser history has no previous application route.
 */
export function navigateBackOrHome(
  canGoBack: boolean,
  goBack: () => void,
  goHome: () => void,
): void {
  if (canGoBack) goBack();
  else goHome();
}
