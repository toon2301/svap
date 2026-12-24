/** Nové načítanie stránky; samostatne, aby ho testy vedeli nahradiť. */
export function reloadPage(): void {
  window.location.reload();
}
