type AnyComponent = (props?: any) => JSX.Element;

declare global {
  interface Window {
    __GUZE_CUSTOM_SETTINGS__?: { component?: AnyComponent };
  }
}

export function setCustomSettingsComponent(component: AnyComponent) {
  if (!window.__GUZE_CUSTOM_SETTINGS__) window.__GUZE_CUSTOM_SETTINGS__ = {};
  window.__GUZE_CUSTOM_SETTINGS__.component = component;
}

export function getCustomSettingsComponent(): AnyComponent | undefined {
  return window.__GUZE_CUSTOM_SETTINGS__?.component;
}


