import {addWebUiListener, sendWithPromise} from 'chrome://resources/js/cr.js';

window.sonectHomeRequest = ({request, onSuccess, onFailure}) => {
  Promise.resolve().then(() => {
    const {action, payload} = JSON.parse(request);
    return sendWithPromise('sonectHome', action, payload);
  }).then(value => onSuccess(JSON.stringify(value)), error => {
    onFailure(400, String(error?.message ?? error));
  });
};

await import('./home-i18n.js');
await import('./home.js');
addWebUiListener('sonect-home-settings', state => window.sonectHomeApply?.(state));
addWebUiListener('sonect-home-voice', phase => window.sonectHomeVoicePhase?.(phase));
